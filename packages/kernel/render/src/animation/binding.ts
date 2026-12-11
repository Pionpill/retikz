import { RetikzRenderError, RetikzRenderErrorCode } from '../error';
import type { WaapiDescriptor } from '../svg/animation';
import type { AnimationControls } from './runtime';

/** WAAPI 接管前的 inline transform style 快照 */
type WaapiStyleBase = Readonly<{
  /** ownership 链的基础节点判别值 */
  kind: 'base';
  /** 接管前的 transform-origin */
  transformOrigin: string;
  /** 接管前的 transform-box */
  transformBox: string;
}>;

/** 单个 controls 对 SVG element inline transform style 的 ownership */
type WaapiStyleOwnership = {
  /** ownership 链节点判别值 */
  kind: 'owner';
  /** 区分同一次 binding 创建的稳定 owner token */
  owner: object;
  /** 本 owner 写入的 transform-origin */
  transformOrigin: string;
  /** 本 owner 写入的 transform-box */
  transformBox: string;
  /** 被本 owner 覆盖的前序 ownership 或基础快照 */
  previous: WaapiStyleOwnership | WaapiStyleBase;
  /** 当前 controls 是否已释放 */
  disposed: boolean;
};

type WaapiTriggerBindingContext = {
  pendingObservers: Set<IntersectionObserver>;
  pendingListenerCleanups: Set<() => void>;
  hasCleanupStarted: () => boolean;
  isBindingActive: () => boolean;
  retainAnimation: (animation: Animation) => boolean;
  markCleanupIncomplete: () => void;
  disposeResources: () => void;
};

const waapiStyleOwnerships = new WeakMap<SVGElement, WaapiStyleOwnership>();

const waapiBindingSetupFailures = new WeakMap<
  RetikzRenderError,
  Readonly<{ cause: unknown; controls: AnimationControls }>
>();

/** 创建 WAAPI binding 构建与初次清理双重失败 */
const createWaapiBindingSetupError = (
  cause: unknown,
  cleanupCause: unknown,
  controls: AnimationControls,
): RetikzRenderError => {
  const error = new RetikzRenderError({
    code: RetikzRenderErrorCode.AnimationWaapiBindingSetupFailed,
    message: 'WAAPI binding setup and cleanup failed',
    details: { cleanupCause, controls },
    cause,
  });
  waapiBindingSetupFailures.set(error, Object.freeze({ cause, controls }));

  return error;
};

const resolveTriggerElement = (element: Element): Element => {
  const ownerId = element.getAttribute('data-retikz-animation-owner');
  if (ownerId === null) return element;

  return (
    Array.from(element.closest('svg')?.querySelectorAll('[data-retikz-id]') ?? []).find(
      candidate => candidate.getAttribute('data-retikz-id') === ownerId,
    ) ?? element
  );
};

const applyTransformOriginOwnership = (
  element: Element,
  transformOrigin: string | undefined,
  styleOwner: object,
  ownedStyles: Map<SVGElement, WaapiStyleOwnership>,
): void => {
  if (!transformOrigin || !(element instanceof SVGElement)) return;

  const existingOwnership = waapiStyleOwnerships.get(element);
  const ownership =
    existingOwnership?.owner === styleOwner
      ? existingOwnership
      : {
          kind: 'owner' as const,
          owner: styleOwner,
          transformOrigin,
          transformBox: 'view-box',
          previous:
            existingOwnership ??
            ({
              kind: 'base',
              transformOrigin: element.style.transformOrigin,
              transformBox: element.style.transformBox,
            } as const),
          disposed: false,
        };

  ownership.transformOrigin = transformOrigin;
  ownership.transformBox = 'view-box';
  waapiStyleOwnerships.set(element, ownership);
  ownedStyles.set(element, ownership);
  element.style.transformOrigin = transformOrigin;
  element.style.transformBox = 'view-box';
};

const releaseOwnedStyle = (
  element: SVGElement,
  ownership: WaapiStyleOwnership,
  ownedStyles: Map<SVGElement, WaapiStyleOwnership>,
): void => {
  if (ownership.disposed) {
    ownedStyles.delete(element);
    return;
  }

  if (waapiStyleOwnerships.get(element) !== ownership) {
    ownership.disposed = true;
    ownedStyles.delete(element);
    return;
  }

  let previous = ownership.previous;
  while (previous.kind === 'owner' && previous.disposed) previous = previous.previous;

  element.style.transformOrigin = previous.transformOrigin;
  element.style.transformBox = previous.transformBox;
  if (previous.kind === 'owner') waapiStyleOwnerships.set(element, previous);
  else waapiStyleOwnerships.delete(element);

  ownership.disposed = true;
  ownedStyles.delete(element);
};

const buildKeyframeOptions = (descriptor: WaapiDescriptor): KeyframeAnimationOptions => ({
  duration: descriptor.timing.duration,
  delay: descriptor.timing.delay,
  easing: descriptor.timing.easing,
  iterations: descriptor.timing.iterations === 'infinite' ? Infinity : descriptor.timing.iterations,
  direction: descriptor.timing.direction as PlaybackDirection | undefined,
  fill: descriptor.timing.fill as FillMode,
});

const bindVisibleTrigger = (
  triggerElement: Element,
  animate: () => Animation | undefined,
  ctx: WaapiTriggerBindingContext,
): void => {
  let consumed = false;
  let registrationInProgress = true;

  /** observer 注册返回后重新读取同步消费与 cleanup 状态 */
  const shouldReleaseObserver = (): boolean => consumed || ctx.hasCleanupStarted();
  const observer = new IntersectionObserver(entries => {
    if (consumed || !ctx.isBindingActive()) return;

    for (const entry of entries) {
      if (!entry.isIntersecting) continue;

      consumed = true;
      const animation = animate();
      if (animation && !ctx.retainAnimation(animation)) return;
      if (!ctx.isBindingActive()) return;

      observer.disconnect();
      if (!registrationInProgress) ctx.pendingObservers.delete(observer);
      return;
    }
  });
  ctx.pendingObservers.add(observer);

  try {
    observer.observe(triggerElement);
  } finally {
    registrationInProgress = false;
  }

  if (shouldReleaseObserver()) {
    ctx.pendingObservers.add(observer);
    if (ctx.hasCleanupStarted()) ctx.markCleanupIncomplete();
    observer.disconnect();
    ctx.pendingObservers.delete(observer);
  }
};

const bindEventTrigger = (
  triggerElement: Element,
  eventName: string,
  animate: () => Animation | undefined,
  ctx: WaapiTriggerBindingContext,
): void => {
  // 复用单个 Animation：每次事件 cancel + play 从头重播，避免每次触发新建并无界堆积
  let animation: Animation | undefined;

  const handler = (): void => {
    if (!ctx.isBindingActive()) return;
    if (animation) {
      animation.cancel();
      if (!ctx.isBindingActive()) return;

      animation.play();
      return;
    }

    const created = animate();
    if (created && ctx.retainAnimation(created)) animation = created;
  };

  const cleanup = () => triggerElement.removeEventListener(eventName, handler);
  ctx.pendingListenerCleanups.add(cleanup);

  try {
    triggerElement.addEventListener(eventName, handler);
  } catch (cause) {
    ctx.pendingListenerCleanups.add(cleanup);
    if (ctx.hasCleanupStarted()) ctx.markCleanupIncomplete();
    throw cause;
  }

  if (ctx.hasCleanupStarted()) {
    ctx.markCleanupIncomplete();
    ctx.pendingListenerCleanups.add(cleanup);
    ctx.disposeResources();
  }
};

/** 判断指定 inline style 当前是否由 WAAPI binding 接管 */
export const isWaapiAnimationStyleOwned = (element: SVGElement, key: string): boolean =>
  (key === 'transform-origin' || key === 'transformOrigin' || key === 'transform-box' || key === 'transformBox') &&
  waapiStyleOwnerships.has(element);

/**
 * 为一组实际 descriptor elements 创建可门控的 WAAPI binding
 * @description gate 只控制事件与可见性触发，供 renderer 在 commit / rollback 间原子切换 binding ownership
 */
export const bindWaapiDescriptorElements = (
  elements: ReadonlyArray<Element>,
  isEnabled: () => boolean,
): AnimationControls => {
  const animations: Array<Animation> = [];
  const pendingAnimations = new Set<Animation>();
  const pendingObservers = new Set<IntersectionObserver>();
  const pendingListenerCleanups = new Set<() => void>();
  const styleOwner = {};
  const ownedStyles = new Map<SVGElement, WaapiStyleOwnership>();
  const hasIO = typeof IntersectionObserver !== 'undefined';
  let cleanupStarted = false;
  let cleanupInProgress = false;
  let cleanupComplete = false;

  /** 外部注册或回调返回后重新读取 cleanup 状态 */
  const hasCleanupStarted = (): boolean => cleanupStarted;

  /** 外部 gate 回调返回后重新读取 cleanup gate */
  const isBindingActive = (): boolean => {
    if (cleanupStarted) return false;
    const enabled = isEnabled();
    return enabled && !cleanupStarted;
  };

  const disposeResources = (): void => {
    if (cleanupComplete || cleanupInProgress) return;

    cleanupStarted = true;
    cleanupInProgress = true;

    try {
      const failures: Array<unknown> = [];
      const attempt = (cleanup: () => void): void => {
        try {
          cleanup();
        } catch (cause) {
          failures.push(cause);
        }
      };

      for (const animation of [...pendingAnimations]) {
        attempt(() => {
          animation.cancel();
          pendingAnimations.delete(animation);
        });
      }

      for (const observer of [...pendingObservers]) {
        attempt(() => {
          observer.disconnect();
          pendingObservers.delete(observer);
        });
      }

      for (const cleanup of [...pendingListenerCleanups]) {
        attempt(() => {
          cleanup();
          pendingListenerCleanups.delete(cleanup);
        });
      }

      for (const [element, ownership] of [...ownedStyles]) {
        attempt(() => releaseOwnedStyle(element, ownership, ownedStyles));
      }

      if (failures.length > 0) throw failures[0];

      cleanupComplete = true;
    } finally {
      cleanupInProgress = false;
    }
  };

  /** 接管外部刚创建的 animation，并在 gate 已失活时立即转入可重试清理 */
  const retainAnimation = (animation: Animation): boolean => {
    pendingAnimations.add(animation);
    if (isBindingActive()) {
      animations.push(animation);
      return true;
    }

    if (cleanupStarted) {
      cleanupComplete = false;
      disposeResources();
      return false;
    }

    animation.cancel();
    pendingAnimations.delete(animation);

    return false;
  };

  const triggerContext: WaapiTriggerBindingContext = {
    pendingObservers,
    pendingListenerCleanups,
    hasCleanupStarted,
    isBindingActive,
    retainAnimation,
    markCleanupIncomplete: () => {
      cleanupComplete = false;
    },
    disposeResources,
  };

  const controls: AnimationControls = Object.freeze({
    play: () => {
      for (const animation of animations) {
        if (cleanupStarted) return;
        animation.play();
      }
    },
    pause: () => {
      for (const animation of animations) {
        if (cleanupStarted) return;
        animation.pause();
      }
    },
    seek: timeMs => {
      for (const animation of animations) {
        if (cleanupStarted) return;
        animation.currentTime = timeMs;
      }
    },
    dispose: disposeResources,
    get time() {
      const first = animations[0] as Animation | undefined;
      return Number(first?.currentTime ?? 0);
    },
    get running() {
      return !cleanupStarted && animations.some(animation => animation.playState === 'running');
    },
  });

  try {
    elements.forEach(element => {
      if (cleanupStarted) return;

      const raw = element.getAttribute('data-retikz-anim');
      if (!raw) return;

      let descriptors: Array<WaapiDescriptor>;
      try {
        descriptors = JSON.parse(raw) as Array<WaapiDescriptor>;
      } catch {
        return;
      }

      const triggerElement = resolveTriggerElement(element);

      for (const descriptor of descriptors) {
        if (hasCleanupStarted()) break;

        applyTransformOriginOwnership(element, descriptor.transformOrigin, styleOwner, ownedStyles);

        const timing = buildKeyframeOptions(descriptor);
        const animate = (): Animation | undefined =>
          (element as unknown as { animate?: (keyframes: unknown, options: unknown) => Animation }).animate?.(
            descriptor.keyframes,
            timing,
          );
        const { trigger } = descriptor;

        if (trigger === 'manual') {
          const animation = animate();
          if (animation && retainAnimation(animation)) animation.pause();
        } else if (trigger === 'visible' && hasIO) {
          bindVisibleTrigger(triggerElement, animate, triggerContext);
        } else if (typeof trigger === 'object') {
          bindEventTrigger(triggerElement, trigger.onEvent, animate, triggerContext);
        }
      }
    });
  } catch (cause) {
    try {
      disposeResources();
    } catch (cleanupCause) {
      throw createWaapiBindingSetupError(cause, cleanupCause, controls);
    }

    throw cause;
  }

  return controls;
};

/** 从 WAAPI setup 双重失败中恢复 owner 必须重试的 controls 与 primary cause */
export const recoverWaapiBindingSetupFailure = (
  cause: unknown,
): Readonly<{ cause: unknown; controls: AnimationControls }> | undefined => {
  if (!(cause instanceof RetikzRenderError)) return undefined;
  return waapiBindingSetupFailures.get(cause);
};
