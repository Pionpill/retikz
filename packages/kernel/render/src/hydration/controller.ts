import { sceneIdentityEquals } from '@retikz/reconciler';

import type { RenderMode } from '../runtime';
import type { HydrationContextBuilder, HydrationContext } from './context';
import { noopAnimationControls } from './context';
import type { ElementHandlers, HydrationHandlers, Locate, HydrationTarget } from './events';
import { EVENT_DOM_TYPE, RetikzEvent } from './events';
import { createHydrationSetupError } from './setup-failure';

/** 水合控制器：根级委托 + enter/leave 合成 + dispose 解绑 */
export type HydrationController = {
  /** 解绑所有根级 listener，之后事件不再触发 */
  dispose: () => void;
};

/** 收集 handlers 注册表中实际用到的 RetikzEvent 集合（决定要在 root 上挂哪些 DOM listener） */
const collectUsedEvents = (handlers: HydrationHandlers): Set<RetikzEvent> => {
  const used = new Set<RetikzEvent>();

  for (const id of Object.keys(handlers)) {
    for (const name of Object.keys(handlers[id]) as Array<RetikzEvent>) {
      if (handlers[id][name] !== undefined) used.add(name);
    }
  }

  return used;
};

/** 命中 id 但调用方未提供 buildContext 时的最小 context（renderer 按实际后端传入；animation no-op） */
const minimalContext = (root: EventTarget, id: string, renderer: RenderMode): HydrationContext => ({
  id,
  renderer,
  element: null,
  root: root as Element,
  point: null,
  animation: noopAnimationControls,
});

/** 查某 id 的某事件 handler 并以 `(event, context)` 调用（缺 handler 静默；context 恒构造） */
const invoke = (
  handlers: HydrationHandlers,
  id: string | null,
  name: RetikzEvent,
  event: Event,
  root: EventTarget,
  buildContext: HydrationContextBuilder | undefined,
  renderer: RenderMode,
): void => {
  if (id === null || !Object.hasOwn(handlers, id)) return;

  const handler: ElementHandlers[RetikzEvent] = handlers[id][name];
  if (handler === undefined) return;

  const context = buildContext ? buildContext(event, id) : minimalContext(root, id, renderer);
  handler(event, context);
};

const publicIdOf = (target: string | HydrationTarget | null): string | null =>
  typeof target === 'string' ? target : (target?.publicId ?? null);

const hydrationTargetEquals = (
  left: string | HydrationTarget | null,
  right: string | HydrationTarget | null,
): boolean => {
  if (typeof left === 'string' || typeof right === 'string') return left === right;
  if (left === null || right === null) return left === right;
  return sceneIdentityEquals(left.semanticOwner, right.semanticOwner);
};

/** 执行 listener teardown；成功项立即移除，失败项保留以允许后续重试 */
const runTeardowns = (teardowns: Array<() => void>, reverse = false): void => {
  const pending = reverse ? [...teardowns].reverse() : [...teardowns];
  let failed = false;
  let firstCause: unknown;

  for (const teardown of pending) {
    try {
      teardown();
      const index = teardowns.indexOf(teardown);
      if (index !== -1) teardowns.splice(index, 1);
    } catch (cause) {
      if (!failed) {
        failed = true;
        firstCause = cause;
      }
    }
  }

  if (failed) throw firstCause;
};

/** 判断 root 是否为可挂 pointerleave/pointerout 的 EventTarget（dispatcher 只需 addEventListener，故恒成立） */
const hasContains = (target: EventTarget): target is Node => typeof (target as Partial<Node>).contains === 'function';

/**
 * 创建交互水合控制器，在根容器上注册事件委托并按命中元素 ID 分发给对应回调
 * @description `click`、`rightClick`、`pointerMove` 等事件直接委托到 `root`；`pointerEnter` 与 `pointerLeave` 通过 `pointermove` 状态机与离场事件统一合成，使 SVG 与 Canvas 行为一致。回调始终以 `(event, context)` 形式调用
 * @param root 挂载根级监听器的容器目标
 * @param handlers 按元素 ID 索引的事件回调注册表
 * @param locate 将原生事件解析为命中元素 ID 或运行时目标的函数
 * @param buildContext 可选的上下文构造器；省略时回退为最小上下文
 * @param renderer 当前渲染后端模式，默认 `'svg'`（仅在回退最小上下文时用于填充 `context.renderer`）
 * @returns 包含 `dispose()` 的控制器句柄，调用后解绑全部监听器
 */
export const createHydrationController = (
  root: EventTarget,
  handlers: HydrationHandlers,
  locate: Locate,
  buildContext?: HydrationContextBuilder,
  renderer: RenderMode = 'svg',
): HydrationController => {
  const used = collectUsedEvents(handlers);
  const teardowns: Array<() => void> = [];
  const controller = Object.freeze({
    dispose: () => {
      runTeardowns(teardowns);
    },
  });

  const listen = (domType: string, listener: (event: Event) => void): void => {
    root.addEventListener(domType, listener);
    teardowns.push(() => root.removeEventListener(domType, listener));
  };

  try {
    // 直接委托的事件（enter/leave 除外，由下方 pointermove 状态机合成）
    for (const name of used) {
      if (name === RetikzEvent.PointerEnter || name === RetikzEvent.PointerLeave) continue;

      listen(EVENT_DOM_TYPE[name], event =>
        invoke(handlers, publicIdOf(locate(event)), name, event, root, buildContext, renderer),
      );
    }

    // enter/leave 合成：仅当注册表里有 enter 或 leave handler 时，才挂 pointermove + 离开整图监听
    const hasEnter = used.has(RetikzEvent.PointerEnter);
    const hasLeave = used.has(RetikzEvent.PointerLeave);
    if (hasEnter || hasLeave) {
      let lastTarget: string | HydrationTarget | null = null;

      // pointermove：按 semantic owner 比较当前 target；变化时旧 public id fire leave、新 public id fire enter，各一次
      // 先推进 lastTarget 再 invoke，避免 callback 抛出污染命中配对
      listen('pointermove', event => {
        const currentTarget = locate(event);
        if (hydrationTargetEquals(currentTarget, lastTarget)) return;

        const previousId = publicIdOf(lastTarget);
        const currentId = publicIdOf(currentTarget);
        lastTarget = currentTarget;
        if (previousId !== null)
          invoke(handlers, previousId, RetikzEvent.PointerLeave, event, root, buildContext, renderer);
        if (currentId !== null)
          invoke(handlers, currentId, RetikzEvent.PointerEnter, event, root, buildContext, renderer);
      });

      // 离开整图：清空命中态、把 last target 的 leave 补一次（同样先清状态再 invoke）
      const leaveWhole = (event: Event): void => {
        if (lastTarget === null) return;

        const previousId = publicIdOf(lastTarget);
        lastTarget = null;
        if (previousId === null) return;

        invoke(handlers, previousId, RetikzEvent.PointerLeave, event, root, buildContext, renderer);
      };

      // pointerleave 不冒泡、只在指针真正离开 root 时触发——最干净的「离开整图」信号
      listen('pointerleave', leaveWhole);

      // 退化兜底：某些环境 pointerleave 缺失，用 pointerout 且 relatedTarget 落在 root 外判定离开整图
      listen('pointerout', event => {
        const related = (event as MouseEvent).relatedTarget;
        const stillInside =
          related !== null &&
          related instanceof Node &&
          hasContains(root) &&
          (root === related || root.contains(related));
        if (!stillInside) leaveWhole(event);
      });
    }
  } catch (cause) {
    try {
      runTeardowns(teardowns, true);
    } catch (cleanupCause) {
      throw createHydrationSetupError(cause, cleanupCause, controller);
    }

    throw cause;
  }

  return controller;
};
