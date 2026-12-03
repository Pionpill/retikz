import type { ValueOf } from '@retikz/foundation';
import type { SceneIdentity } from '@retikz/reconciler';

import type { HydrationContext } from './context';

/** 面向用户的语义化水合事件名称 */
export const RetikzEvent = {
  /** 单击 */
  Click: 'click',
  /** 双击 */
  DoubleClick: 'doubleClick',
  /** 右键（默认不阻止浏览器右键菜单，需在回调中自行调用 `preventDefault`） */
  RightClick: 'rightClick',
  /** 指针按下 */
  PointerDown: 'pointerDown',
  /** 指针抬起 */
  PointerUp: 'pointerUp',
  /** 指针移动 */
  PointerMove: 'pointerMove',
  /** 指针进入图元（由 `pointermove` 状态机合成，跨子元素不重复触发） */
  PointerEnter: 'pointerEnter',
  /** 指针离开图元（由 `pointermove` 状态机合成） */
  PointerLeave: 'pointerLeave',
  /** 滚轮 */
  Wheel: 'wheel',
} as const;

/** 水合事件名联合 */
export type RetikzEvent = ValueOf<typeof RetikzEvent>;

/**
 * `RetikzEvent` 到原生 DOM 事件名的映射表（供根级 `addEventListener` 使用）
 * @description 不包含 `pointerEnter` 与 `pointerLeave`，这两项由水合控制器通过 `pointermove` 统一合成
 */
export const EVENT_DOM_TYPE: Record<Exclude<RetikzEvent, 'pointerEnter' | 'pointerLeave'>, string> = {
  click: 'click',
  doubleClick: 'dblclick',
  rightClick: 'contextmenu',
  pointerDown: 'pointerdown',
  pointerUp: 'pointerup',
  pointerMove: 'pointermove',
  wheel: 'wheel',
};

/**
 * 水合事件回调函数，接收原生事件与渲染无关的运行时上下文
 * @param event 原生 DOM 事件对象
 * @param context 包含命中元素 ID、元数据、几何、坐标与动画控制的运行时上下文
 */
export type HydrationHandler = (event: Event, context: HydrationContext) => void;

/** 单个元素 ID 对应的事件名到回调映射 */
export type ElementHandlers = Partial<Record<RetikzEvent, HydrationHandler>>;

/** 按元素 ID 索引的水合事件回调注册表 */
export type HydrationHandlers = Record<string, ElementHandlers>;

/** 事件定位命中的运行时实例与语义归属 */
export type HydrationTarget = Readonly<{
  /** 图元在逻辑树中当前出现位置的身份 */
  identity: SceneIdentity;
  /** 聚合多个图元的语义归属身份 */
  semanticOwner: SceneIdentity;
  /** 事件注册表使用的公开 ID；匿名实例可省略 */
  publicId?: string;
}>;

/** 将原生事件定位到公开元素 ID 或运行时目标；未命中时返回 `null` */
export type Locate = (event: Event) => string | HydrationTarget | null;
