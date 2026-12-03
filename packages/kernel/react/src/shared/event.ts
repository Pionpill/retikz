import type { HydrationHandler, RetikzEvent } from '@retikz/render/hydration';

/**
 * 内核图元的水合事件属性（`on<Event>`）
 * @description 仅作类型声明；回调不进入 Core IR，也不在组件渲染阶段执行，而是由 `<Layout>` 在收集阶段按元素 `id` 提取并交由渲染运行时绑定。回调签名为 `(event, context)`，第二参数提供命中图元的 `id`、元数据、几何、DOM 节点（Canvas 模式下为 `null`）与动画控制，仅接收第一参数的写法同样兼容。`<Node>`、`<Path>`、`<Draw>` 与 `<Scope>` 复用此类型，`<Coordinate>` 无可命中区域不提供事件属性
 */
export type HydrationEventProps = {
  /** 单击该图元（对应 DOM `click`） */
  onClick?: HydrationHandler;
  /** 双击该图元（对应 DOM `dblclick`） */
  onDoubleClick?: HydrationHandler;
  /** 右键该图元（对应 DOM `contextmenu`）；默认不阻止浏览器菜单，如需禁用请在回调内调用 `event.preventDefault()` */
  onRightClick?: HydrationHandler;
  /** 指针在该图元上按下（对应 DOM `pointerdown`） */
  onPointerDown?: HydrationHandler;
  /** 指针在该图元上抬起（对应 DOM `pointerup`） */
  onPointerUp?: HydrationHandler;
  /** 指针在该图元上移动（对应 DOM `pointermove`） */
  onPointerMove?: HydrationHandler;
  /** 指针进入该图元（由 `pointermove` 与命中 `id` 状态机合成，跨子元素不重复触发） */
  onPointerEnter?: HydrationHandler;
  /** 指针离开该图元（由 `pointermove` 与命中 `id` 状态机合成） */
  onPointerLeave?: HydrationHandler;
  /** 在该图元上滚动滚轮（对应 DOM `wheel`） */
  onWheel?: HydrationHandler;
};

/**
 * `HydrationEventProps` 属性名到 `RetikzEvent` 事件名的映射表
 * @description 作为唯一真源将组件上的 `on<Event>` 属性转换为注册表中的事件键（例如 `onClick` 对应 `click`、`onPointerEnter` 对应 `pointerEnter`），避免在收集逻辑中分散维护字符串规则
 */
export const EVENT_PROP_TO_NAME = {
  onClick: 'click',
  onDoubleClick: 'doubleClick',
  onRightClick: 'rightClick',
  onPointerDown: 'pointerDown',
  onPointerUp: 'pointerUp',
  onPointerMove: 'pointerMove',
  onPointerEnter: 'pointerEnter',
  onPointerLeave: 'pointerLeave',
  onWheel: 'wheel',
} as const satisfies Record<keyof HydrationEventProps, RetikzEvent>;

/** 水合事件 prop 名联合（`onClick` | `onDoubleClick` | …） */
export type HydrationEventPropName = keyof typeof EVENT_PROP_TO_NAME;
