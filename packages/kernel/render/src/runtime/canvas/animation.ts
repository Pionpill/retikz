import type { Scene, ScenePrimitive } from '@retikz/core';
import { encodePropertyPath } from '@retikz/foundation';
import type { PropertyPath } from '@retikz/foundation';
import { sceneIdentityEquals } from '@retikz/reconciler';

import { prepareRuntimeSceneContent } from '../../_shared';
import {
  createClock,
  createIdClockRegistry,
  sceneAnimationDurationMs,
  sceneHasAnimations,
  sceneHasAutoplayTrigger,
} from '../../animation';
import type { AnimationControls, IdClockRegistry } from '../../animation';
import type { PrimAnimationResolution } from '../../canvas';
import { renderToCanvas } from '../../canvas/dom';
import { RetikzRenderError, RetikzRenderErrorCode } from '../../error';
import {
  collectCanvasVisibleAnimationIds,
  createCanvasIdAnimationControls,
  createClockAnimationControls,
  isCanvasAnimationIdVisible,
} from '../../hydration';
import type { HydrationAnimationControls, HydrationTarget } from '../../hydration';
import type { InputRenderRuntimeConfig } from '../config';
import type { CanvasRendererImmutableOptions } from '../renderer';
import { occurrenceAnimationTracks, SceneAnimationOccurrenceChangeKind } from '../runtime-options';
import type { SceneAnimationDescriptorDiff } from '../runtime-options';
import type { SceneRuntimeSnapshot } from '../scene-frame';
import { createSceneIdentityMap, createSemanticOwnerPublicIdMap, runBestEffortCleanup } from '../shared';
import type { SceneIdentityMap } from '../shared';
import type { CanvasImageResolver } from './images';
import { prepareCanvasScene, primitiveAtPath } from './scene';

/** Canvas 动画帧使用的 identity-tokenized Scene 与逐 occurrence clock resolver */
export type CanvasAnimationFrame = Readonly<{
  /** primitive id 已替换为 renderer 私有 occurrence token 的 Scene */
  scene: Scene;
  /** 把 coarse clock 折算为独立 Scene root timeline 时刻 */
  resolveRootAnimationTime: (time: number) => number;
  /** 按 occurrence token 解析本帧动画状态 */
  resolvePrimAnimation: (id: string | undefined, time: number) => PrimAnimationResolution;
}>;

/** Canvas 动画 candidate 在 bitmap staging 与 commit 间共享的状态 */
type CanvasAnimationCandidate = CanvasAnimationFrame &
  Readonly<{
    /** 发布 candidate registry/Scene/clock，并返回 transaction rollback */
    commit: () => () => void;
  }>;

/** 一次 committed Canvas 动画的 clock、per-occurrence controls 与重绘生命周期 */
export type CanvasAnimationState = Readonly<{
  /** 全场景共享 coarse clock */
  controls: AnimationControls;
  /** 创建绑定命中 SceneIdentity 的 hydration 控制器 */
  createHydrationControls: (target: HydrationTarget) => HydrationAnimationControls;
  /** 按已确定的 public id 创建控制器，供合成 enter/leave context 保持 previous target 语义 */
  makeHydrationControlsForPublicId: (publicId: string) => HydrationAnimationControls;
  /** 构造不触碰 committed state 的 candidate Scene/registry */
  stage: (
    snapshot: SceneRuntimeSnapshot,
    config: InputRenderRuntimeConfig,
    diff: SceneAnimationDescriptorDiff,
  ) => CanvasAnimationCandidate;
  /** 以当前 clock state 重绘 committed Scene */
  renderFrame: () => void;
  /** 在候选 commit 中暂时关闭旧 controls，并返回原 running 状态 */
  suspend: () => boolean;
  /** rollback 时恢复旧 controls 可见性与 running 状态 */
  resume: (running: boolean) => void;
  /** 释放 clock 与可见性监听 */
  dispose: () => void;
}>;

/** Canvas animation Scene 的 SceneIdentity 与 public id 索引 */
type CanvasAnimationOccurrenceIndex = Readonly<{
  /** 用 renderer 私有 occurrence token 替换 primitive id 的 Scene */
  scene: Scene;
  /** SceneIdentity 到私有 occurrence token */
  tokenByIdentity: SceneIdentityMap<string>;
  /** public id 到全部 occurrence token，供显式 hydration id 控制 */
  tokensByPublicId: ReadonlyMap<string, ReadonlyArray<string>>;
}>;

/** 跨 prepared token 保留失败 Canvas animation state 的清理队列 */
type CanvasAnimationCleanupQueue = Readonly<{
  /** 尝试清理 state；失败时保留到 pending 队列 */
  dispose: (state: CanvasAnimationState) => void;
  /** 直接保留已确认初次清理失败的 state */
  retain: (state: CanvasAnimationState) => void;
  /** best-effort 重试全部 pending state */
  disposePending: () => void;
}>;

type ListenerRegistration = { state: 'idle' | 'registering' | 'registered'; cleanupRequested: boolean };

type VisibilityBindingDeps = {
  host: HTMLCanvasElement;
  scene: Scene;
  registry: IdClockRegistry;
  getClockTime: () => number;
  canSchedule: () => boolean;
  onActivateChanged: () => void;
  setVisibleTeardown: (teardown: (() => void) | undefined) => void;
  clearVisibleTeardownIf: (teardown: () => void) => void;
  markNotDisposed: () => void;
};

type CommittedAnimationSnapshot = {
  occurrenceIndex: CanvasAnimationOccurrenceIndex;
  animationSnapshot: SceneRuntimeSnapshot;
  scene: Scene;
  animationConfig: InputRenderRuntimeConfig;
  registry: IdClockRegistry;
  timelineEndByToken: Map<string, number | null>;
  rootTimelineStart: number;
};

const canvasVisibilitySetupFailures = new WeakMap<RetikzRenderError, Readonly<{ cause: unknown }>>();

const canvasAnimationSetupFailures = new WeakMap<
  RetikzRenderError,
  Readonly<{ cause: unknown; state: CanvasAnimationState }>
>();

const canvasAnimationCommitRecoveryFailures = new WeakMap<
  RetikzRenderError,
  Readonly<{ cause: unknown; retryRollback: () => void }>
>();

/** 读取单个 occurrence 自身动画 descriptor 的有限结束时刻 */
const primitiveAnimationDurationMs = (primitive: ScenePrimitive, snapshot: SceneRuntimeSnapshot): number | null =>
  sceneAnimationDurationMs({
    layout: { x: 0, y: 0, width: 0, height: 0 },
    resources: { paints: [], clips: [] },
    primitives: [],
    animations: occurrenceAnimationTracks(primitive, snapshot),
  });

/** 判断 readonly Runtime descriptor 集合是否含 load / 缺省自动播放 track */
const runtimeAnimationsHaveAutoplay = (
  animations: ScenePrimitive['animations'] | SceneRuntimeSnapshot['scene']['animations'],
): boolean => animations?.some(track => track.trigger === undefined || track.trigger === 'load') === true;

const resolveWithRegistry = (
  candidate: IdClockRegistry,
  id: string | undefined,
  time: number,
): PrimAnimationResolution =>
  id !== undefined && candidate.isStopped(id)
    ? { mode: 'skip' }
    : {
        mode: 'at',
        time: candidate.timeFor(id, time),
        includeNonAutoplay: candidate.isActive(id),
      };

/** 创建 Canvas visibility 注册与初次清理双重失败 */
const createCanvasVisibilitySetupError = (cause: unknown, cleanupCause: unknown): RetikzRenderError => {
  const error = new RetikzRenderError({
    code: RetikzRenderErrorCode.CanvasVisibilitySetupFailed,
    message: 'Canvas visibility setup and cleanup failed',
    details: { cleanupCause },
    cause,
  });
  canvasVisibilitySetupFailures.set(error, Object.freeze({ cause }));

  return error;
};

/** 创建 Canvas animation 构建与清理双重失败 */
const createCanvasAnimationSetupError = (
  cause: unknown,
  cleanupCause: unknown,
  state: CanvasAnimationState,
): RetikzRenderError => {
  const error = new RetikzRenderError({
    code: RetikzRenderErrorCode.CanvasAnimationSetupFailed,
    message: 'Canvas animation setup and cleanup failed',
    details: { cleanupCause },
    cause,
  });
  canvasAnimationSetupFailures.set(error, Object.freeze({ cause, state }));

  return error;
};

/** 创建 Canvas clock candidate 与内部恢复双重失败 */
const createCanvasAnimationCommitRecoveryError = (
  cause: unknown,
  rollbackCause: unknown,
  retryRollback: () => void,
): RetikzRenderError => {
  const error = new RetikzRenderError({
    code: RetikzRenderErrorCode.CanvasAnimationCommitRecoveryFailed,
    message: 'Canvas animation clock replacement and recovery failed',
    details: { rollbackCause },
    cause,
  });
  canvasAnimationCommitRecoveryFailures.set(error, Object.freeze({ cause, retryRollback }));

  return error;
};

/** 为 Canvas animation runtime 建立稳定 occurrence token 与内部 Scene */
const createCanvasAnimationOccurrenceIndex = (
  snapshot: SceneRuntimeSnapshot,
  previous: CanvasAnimationOccurrenceIndex | undefined,
  allocateToken: () => string,
): CanvasAnimationOccurrenceIndex => {
  const tokenByIdentity = createSceneIdentityMap<string>([]);
  const tokenByPath = new Map<string, string>();
  const tokensByPublicId = new Map<string, Array<string>>();
  const publicIdByOwner = createSemanticOwnerPublicIdMap(snapshot.topology);

  for (const node of snapshot.topology) {
    const token = previous?.tokenByIdentity.get(node.identity) ?? allocateToken();
    if (!tokenByIdentity.set(node.identity, token))
      throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'Canvas animation topology has duplicate identity');

    tokenByPath.set(encodePropertyPath(node.primitivePath), token);
    const publicId = node.publicId ?? publicIdByOwner.get(node.semanticOwner);
    if (publicId !== undefined) {
      const tokens = tokensByPublicId.get(publicId) ?? [];
      tokens.push(token);
      tokensByPublicId.set(publicId, tokens);
    }
  }

  const stamp = (primitive: ScenePrimitive, path: PropertyPath): ScenePrimitive => {
    const token = tokenByPath.get(encodePropertyPath(path));
    if (token === undefined)
      throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'Canvas animation topology is incomplete');

    return {
      ...primitive,
      id: token,
      ...(primitive.type === 'group'
        ? { children: primitive.children.map((child, index) => stamp(child, [...path, 'children', index])) }
        : {}),
    };
  };

  return Object.freeze({
    scene: prepareRuntimeSceneContent({
      ...snapshot.scene,
      primitives: snapshot.scene.primitives.map((primitive, index) => stamp(primitive, ['primitives', index])),
    }),
    tokenByIdentity,
    tokensByPublicId: new Map(
      Array.from(tokensByPublicId, ([publicId, tokens]) => [publicId, Object.freeze(tokens)] as const),
    ),
  });
};

/** 绑定可见性监听与 rAF 节流激活循环，支持注册期间同步重入 cleanup 的原子回收 */
const bindCanvasVisibilityListeners = (deps: VisibilityBindingDeps): void => {
  const visibleIds = collectCanvasVisibleAnimationIds(deps.scene);
  if (!deps.canSchedule() || visibleIds.size === 0 || typeof window === 'undefined') return;

  const activated = new Set(Array.from(visibleIds).filter(id => deps.registry.isActive(id)));
  const scrollRegistration: ListenerRegistration = { state: 'idle', cleanupRequested: false };
  const resizeRegistration: ListenerRegistration = { state: 'idle', cleanupRequested: false };
  let scheduled: number | undefined;
  let scheduleInProgress = false;

  const activate = (): void => {
    scheduled = undefined;
    if (!deps.canSchedule()) return;

    let changed = false;
    for (const id of visibleIds) {
      if (activated.has(id) || !isCanvasAnimationIdVisible(deps.host, deps.scene, id)) continue;

      deps.registry.restart(id, deps.getClockTime());
      activated.add(id);
      changed = true;
    }

    if (changed) deps.onActivateChanged();
  };

  /** 清理 listener；注册尚未返回时先关闭发布资格，由注册方在返回后接管清理 */
  const removeListener = (registration: ListenerRegistration, remove: () => void): void => {
    if (registration.state === 'idle') return;
    if (registration.state === 'registering') {
      registration.cleanupRequested = true;
      return;
    }

    remove();
    registration.state = 'idle';
    registration.cleanupRequested = false;
  };

  const teardown = (): void => {
    runBestEffortCleanup([
      () => removeListener(scrollRegistration, () => window.removeEventListener('scroll', schedule, true)),
      () => removeListener(resizeRegistration, () => window.removeEventListener('resize', schedule)),
      () => {
        const frame = scheduled;
        if (frame === undefined) return;

        window.cancelAnimationFrame(frame);
        if (scheduled === frame) scheduled = undefined;
      },
    ]);
  };

  /** 外部 listener 注册返回后重新读取 registration 与 visibility gate */
  const canPublishListener = (registration: ListenerRegistration): boolean =>
    !registration.cleanupRequested && deps.canSchedule();

  const registerListener = (registration: ListenerRegistration, register: () => void): boolean => {
    registration.state = 'registering';
    registration.cleanupRequested = false;

    try {
      register();
    } catch (cause) {
      registration.state = 'registered';
      throw cause;
    }

    registration.state = 'registered';
    if (canPublishListener(registration)) return true;

    deps.setVisibleTeardown(teardown);

    try {
      teardown();
      deps.clearVisibleTeardownIf(teardown);
    } catch (cause) {
      deps.markNotDisposed();
      throw cause;
    }

    return false;
  };

  const schedule = (): void => {
    if (!deps.canSchedule() || scheduled !== undefined || scheduleInProgress) return;

    scheduleInProgress = true;

    try {
      const registration = { consumed: false, frame: undefined as number | undefined };
      const frame = window.requestAnimationFrame(() => {
        registration.consumed = true;
        if (scheduled === registration.frame) scheduled = undefined;
        activate();
      });
      registration.frame = frame;
      if (registration.consumed) return;

      scheduled = frame;
      if (deps.canSchedule()) return;

      try {
        window.cancelAnimationFrame(frame);
        if (scheduled === frame) scheduled = undefined;
      } catch (cause) {
        deps.setVisibleTeardown(teardown);
        deps.markNotDisposed();
        throw cause;
      }
    } finally {
      scheduleInProgress = false;
    }
  };

  deps.setVisibleTeardown(teardown);

  try {
    if (!registerListener(scrollRegistration, () => window.addEventListener('scroll', schedule, true))) return;
    if (!registerListener(resizeRegistration, () => window.addEventListener('resize', schedule))) return;
    schedule();
  } catch (cause) {
    try {
      teardown();
      deps.clearVisibleTeardownIf(teardown);
    } catch (cleanupCause) {
      throw createCanvasVisibilitySetupError(cause, cleanupCause);
    }

    throw cause;
  }
};

/** 创建 renderer 生命周期内的 Canvas animation 清理队列 */
export const createCanvasAnimationCleanupQueue = (): CanvasAnimationCleanupQueue => {
  const pending = new Set<CanvasAnimationState>();

  const dispose = (state: CanvasAnimationState): void => {
    try {
      state.dispose();
      pending.delete(state);
    } catch (cause) {
      pending.add(state);
      throw cause;
    }
  };

  const retain = (state: CanvasAnimationState): void => {
    pending.add(state);
  };

  const disposePending = (): void => {
    runBestEffortCleanup([...pending].map(state => () => dispose(state)));
  };

  return Object.freeze({ dispose, retain, disposePending });
};

/** 恢复 Canvas animation setup 双重失败中的 primary cause 与 retryable state */
export const recoverCanvasAnimationSetupFailure = (
  cause: unknown,
): Readonly<{ cause: unknown; state: CanvasAnimationState }> | undefined => {
  if (!(cause instanceof RetikzRenderError)) return undefined;
  return canvasAnimationSetupFailures.get(cause);
};

/** 恢复 Canvas animation clock 替换与回滚双重失败中的 primary cause 与 retryRollback */
export const recoverCanvasAnimationCommitFailure = (
  cause: unknown,
): Readonly<{ cause: unknown; retryRollback: () => void }> | undefined => {
  if (!(cause instanceof RetikzRenderError)) return undefined;
  return canvasAnimationCommitRecoveryFailures.get(cause);
};

/** 创建共享 coarse clock 与独立 per-id clock registry 驱动的 Canvas 动画 */
export const createCanvasAnimation = (
  host: HTMLCanvasElement,
  snapshot: SceneRuntimeSnapshot,
  config: InputRenderRuntimeConfig,
  options: CanvasRendererImmutableOptions,
  getImage: CanvasImageResolver,
): CanvasAnimationState | undefined => {
  if (
    config.animation?.enabled === false ||
    config.animation?.snapshotAt !== undefined ||
    !sceneHasAnimations(prepareCanvasScene(snapshot))
  ) {
    return undefined;
  }

  let tokenSequence = 0;
  const allocateToken = (): string => `retikz-canvas-animation-${tokenSequence++}`;
  const initialOccurrenceIndex = createCanvasAnimationOccurrenceIndex(snapshot, undefined, allocateToken);

  const committed: CommittedAnimationSnapshot = {
    occurrenceIndex: initialOccurrenceIndex,
    animationSnapshot: snapshot,
    scene: initialOccurrenceIndex.scene,
    animationConfig: config,
    registry: createIdClockRegistry(),
    timelineEndByToken: new Map<string, number | null>(),
    rootTimelineStart: 0,
  };

  let clock: AnimationControls;
  let clockEnd: number | null = 0;
  let visibleTeardown: (() => void) | undefined;
  let coarsePlayRequested = false;
  let enabled = true;
  let cleanupStarted = false;
  let cleanupInProgress = false;
  let disposed = false;
  let clockDisposed = false;
  let clockReplacementInProgress = false;

  /** 外部 animation callback 返回后重新读取 renderer animation gate */
  const isAnimationStateActive = (): boolean => enabled && !cleanupStarted;

  const renderFrame = (time = clock.time): void => {
    if (!enabled || cleanupStarted) return;

    renderToCanvas(host, committed.scene, {
      devicePixelRatio: options.devicePixelRatio,
      time,
      rootAnimationTime: Math.max(0, time - committed.rootTimelineStart),
      resolvePrimAnimation: id => resolveWithRegistry(committed.registry, id, time),
      getImage,
    });
  };

  /** 计算当前 Scene root 与各 occurrence timeline 的全局 envelope 终点 */
  const animationEnvelopeEnd = (): number | null => {
    const sceneDuration = sceneAnimationDurationMs(committed.scene);
    const rootDuration = sceneAnimationDurationMs({ ...committed.scene, primitives: [] });
    const occurrenceEnds = [...committed.timelineEndByToken.values()];
    if (sceneDuration === null || rootDuration === null || occurrenceEnds.includes(null)) return null;

    const finiteOccurrenceEnds = occurrenceEnds.filter((value): value is number => value !== null);

    return Math.max(sceneDuration, committed.rootTimelineStart + rootDuration, ...finiteOccurrenceEnds);
  };

  const bindVisibility = (): void => {
    visibleTeardown?.();
    visibleTeardown = undefined;

    bindCanvasVisibilityListeners({
      host,
      scene: committed.scene,
      registry: committed.registry,
      getClockTime: () => clock.time,
      canSchedule: () => enabled && !cleanupStarted,
      onActivateChanged: () => {
        startActiveTimelines();
        renderFrame();
      },
      setVisibleTeardown: teardown => {
        visibleTeardown = teardown;
      },
      clearVisibleTeardownIf: teardown => {
        if (visibleTeardown === teardown) visibleTeardown = undefined;
      },
      markNotDisposed: () => {
        disposed = false;
      },
    });
  };

  /** 外部 cleanup 返回后重新读取 replacement gate，避免闭包状态被同步重入改写 */
  const canContinueClockReplacement = (): boolean => !cleanupStarted && clockReplacementInProgress;

  const replaceClock = (time: number, shouldPlay: boolean): void => {
    if (cleanupStarted || clockReplacementInProgress) return;

    clockReplacementInProgress = true;

    try {
      visibleTeardown?.();
      visibleTeardown = undefined;
      if (!canContinueClockReplacement()) return;

      clock.dispose();
      if (!canContinueClockReplacement()) return;

      clockEnd = animationEnvelopeEnd();
      clock = createClock({ durationMs: clockEnd, onFrame: renderFrame });
      clock.seek(time);
      if (!canContinueClockReplacement()) return;

      bindVisibility();
      if (shouldPlay && canContinueClockReplacement()) clock.play();
    } finally {
      clockReplacementInProgress = false;
    }
  };

  /** per-id play/restart/seek 后按有效时刻刷新 finite envelope，并确保新 clock 推进 */
  const startActiveTimelines = (): void => {
    if (!enabled || cleanupStarted) return;

    const currentTime = clock.time;
    for (const node of committed.animationSnapshot.topology) {
      const token = committed.occurrenceIndex.tokenByIdentity.get(node.identity);
      if (token === undefined || !committed.registry.isActive(token)) continue;
      const primitive = primitiveAtPath(committed.animationSnapshot, node.primitivePath);
      if (primitive === undefined) continue;

      const duration = primitiveAnimationDurationMs(primitive, committed.animationSnapshot);
      const effectiveTime = committed.registry.timeFor(token, currentTime);
      committed.timelineEndByToken.set(
        token,
        duration === null ? null : currentTime + Math.max(0, duration - effectiveTime),
      );
    }

    const requiredEnd = animationEnvelopeEnd();
    const requiresReplacement = requiredEnd === null ? clockEnd !== null : clockEnd !== null && requiredEnd > clockEnd;
    if (requiresReplacement) replaceClock(currentTime, true);
    else clock.play();
  };

  for (const node of snapshot.topology) {
    const token = committed.occurrenceIndex.tokenByIdentity.get(node.identity);
    const primitive = primitiveAtPath(snapshot, node.primitivePath);
    if (token !== undefined && primitive !== undefined)
      committed.timelineEndByToken.set(token, primitiveAnimationDurationMs(primitive, snapshot));
  }

  clockEnd = sceneAnimationDurationMs(committed.scene);
  clock = createClock({ durationMs: clockEnd, onFrame: renderFrame });

  const dispose = (): void => {
    if (disposed || cleanupInProgress) return;

    cleanupStarted = true;
    cleanupInProgress = true;
    enabled = false;

    try {
      runBestEffortCleanup([
        () => {
          const teardown = visibleTeardown;
          if (teardown === undefined) return;

          teardown();
          if (visibleTeardown === teardown) visibleTeardown = undefined;
        },
        () => {
          if (clockDisposed) return;
          clock.dispose();
          clockDisposed = true;
        },
      ]);
      disposed = true;
    } finally {
      cleanupInProgress = false;
    }
  };

  const controls: AnimationControls = Object.freeze({
    play: () => {
      if (!enabled || cleanupStarted) return;
      clock.play();
      if (isAnimationStateActive()) coarsePlayRequested = true;
    },
    pause: () => {
      if (!enabled || cleanupStarted) return;
      clock.pause();
      if (isAnimationStateActive()) coarsePlayRequested = false;
    },
    seek: (timeMs: number) => {
      if (enabled && !cleanupStarted) clock.seek(timeMs);
    },
    dispose,
    get time() {
      return clock.time;
    },
    get running() {
      return enabled && !cleanupStarted && clock.running;
    },
  });

  /** 以 renderer-private token 与默认 public id 创建一组 per-id hydration controls */
  const createHydrationControls = (defaultId: string): HydrationAnimationControls =>
    createCanvasIdAnimationControls({
      registry: committed.registry,
      clockTime: () => clock.time,
      ensurePlaying: startActiveTimelines,
      renderFrame: () => renderFrame(),
      defaultId,
      resolveIds: publicId => committed.occurrenceIndex.tokensByPublicId.get(publicId),
    });

  const state: CanvasAnimationState = Object.freeze({
    controls,
    createHydrationControls: target => {
      if (!enabled || cleanupStarted) return createClockAnimationControls(undefined);

      const defaultToken = committed.occurrenceIndex.tokenByIdentity.get(target.identity);
      if (defaultToken === undefined) return createClockAnimationControls(undefined);

      return createHydrationControls(target.publicId ?? defaultToken);
    },
    makeHydrationControlsForPublicId: publicId => {
      if (!enabled || cleanupStarted) return createClockAnimationControls(undefined);
      const defaultToken = committed.occurrenceIndex.tokensByPublicId.get(publicId)?.[0];
      return defaultToken === undefined ? createClockAnimationControls(undefined) : createHydrationControls(publicId);
    },
    stage: (nextSnapshot, nextConfig, diff) => {
      const nextOccurrenceIndex = createCanvasAnimationOccurrenceIndex(
        nextSnapshot,
        committed.occurrenceIndex,
        allocateToken,
      );
      const candidateRegistry = createIdClockRegistry();
      candidateRegistry.restore(committed.registry.capture());
      const candidateTimelineEndByToken = new Map(committed.timelineEndByToken);
      const candidateTime = clock.time;
      const candidateRootTimelineStart = diff.rootChanged ? candidateTime : committed.rootTimelineStart;
      let restartedAutoplay = diff.rootChanged && runtimeAnimationsHaveAutoplay(nextSnapshot.scene.animations);

      for (const change of diff.occurrences) {
        const currentToken = committed.occurrenceIndex.tokenByIdentity.get(change.identity);
        const nextToken = nextOccurrenceIndex.tokenByIdentity.get(change.identity);
        if (change.kind === SceneAnimationOccurrenceChangeKind.Removed) {
          if (currentToken !== undefined) {
            candidateRegistry.remove(currentToken);
            candidateTimelineEndByToken.delete(currentToken);
          }
          continue;
        }

        if (
          (change.kind === SceneAnimationOccurrenceChangeKind.Added ||
            change.kind === SceneAnimationOccurrenceChangeKind.Changed) &&
          nextToken !== undefined
        ) {
          candidateRegistry.restartTimeline(nextToken, candidateTime);
          const node = nextSnapshot.topology.find(item => sceneIdentityEquals(item.identity, change.identity));
          const primitive = node === undefined ? undefined : primitiveAtPath(nextSnapshot, node.primitivePath);
          if (primitive === undefined) {
            throw new RetikzRenderError(
              RetikzRenderErrorCode.Runtime,
              'Canvas animation occurrence topology is incomplete',
            );
          }

          const duration = primitiveAnimationDurationMs(primitive, nextSnapshot);
          candidateTimelineEndByToken.set(nextToken, duration === null ? null : candidateTime + duration);
          restartedAutoplay ||= runtimeAnimationsHaveAutoplay(occurrenceAnimationTracks(primitive, nextSnapshot));
        }
      }

      const candidateFrame: CanvasAnimationFrame = Object.freeze({
        scene: nextOccurrenceIndex.scene,
        resolveRootAnimationTime: time => Math.max(0, time - candidateRootTimelineStart),
        resolvePrimAnimation: (id, time) => resolveWithRegistry(candidateRegistry, id, time),
      });

      return Object.freeze({
        ...candidateFrame,
        commit: () => {
          const previousSnapshot: CommittedAnimationSnapshot = { ...committed };
          const previousTime = clock.time;
          const previousRunning = clock.running;
          const previousAutoplay = sceneHasAutoplayTrigger(committed.scene);

          Object.assign(committed, {
            occurrenceIndex: nextOccurrenceIndex,
            animationSnapshot: nextSnapshot,
            scene: nextOccurrenceIndex.scene,
            animationConfig: nextConfig,
            registry: candidateRegistry,
            timelineEndByToken: candidateTimelineEndByToken,
            rootTimelineStart: candidateRootTimelineStart,
          });

          const nextAutoplay = sceneHasAutoplayTrigger(committed.scene);
          const shouldPlay =
            coarsePlayRequested ||
            committed.registry.hasActive() ||
            restartedAutoplay ||
            (nextAutoplay && (previousAutoplay ? previousRunning : true));

          const restoreCommitted = (): void => {
            Object.assign(committed, previousSnapshot);
          };

          try {
            replaceClock(previousTime, shouldPlay);
          } catch (cause) {
            restoreCommitted();
            const retryRollback = (): void => replaceClock(previousTime, previousRunning);

            try {
              retryRollback();
            } catch (rollbackCause) {
              throw createCanvasAnimationCommitRecoveryError(cause, rollbackCause, retryRollback);
            }

            throw cause;
          }

          return () => {
            restoreCommitted();
            replaceClock(previousTime, previousRunning);
          };
        },
      });
    },
    renderFrame: () => renderFrame(),
    suspend: () => {
      if (!enabled || cleanupStarted) return false;

      const running = clock.running;
      enabled = false;
      runBestEffortCleanup([
        () => {
          const teardown = visibleTeardown;
          if (teardown === undefined) return;

          teardown();
          if (visibleTeardown === teardown) visibleTeardown = undefined;
        },
        () => clock.pause(),
      ]);

      return running;
    },
    resume: running => {
      if (enabled || cleanupStarted) return;
      enabled = true;
      runBestEffortCleanup([bindVisibility, () => (running && enabled && !cleanupStarted ? clock.play() : undefined)]);
    },
    dispose,
  });

  try {
    bindVisibility();
    if (sceneHasAutoplayTrigger(committed.scene)) clock.play();
  } catch (cause) {
    const setupCause =
      cause instanceof RetikzRenderError ? (canvasVisibilitySetupFailures.get(cause)?.cause ?? cause) : cause;

    try {
      state.dispose();
    } catch (cleanupCause) {
      throw createCanvasAnimationSetupError(setupCause, cleanupCause, state);
    }

    throw setupCause;
  }

  return state;
};
