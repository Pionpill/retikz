import type { ElementHandlers, HydrationHandler, HydrationHandlers } from '@retikz/render/hydration';
import type { ReactNode } from 'react';
import { Children, Fragment, isValidElement } from 'react';

import { KernelDisplayName, getDisplayName, resolveInputEmbedAdapter, EVENT_PROP_TO_NAME } from '../shared';
import type { HydrationEventPropName } from '../shared';

/** 从元素属性中提取 `on<Event>` 事件回调并转换为 `ElementHandlers`（无回调时返回空对象） */
const readElementHandlers = (props: Record<string, unknown>): ElementHandlers => {
  const handlers: ElementHandlers = {};

  for (const propName of Object.keys(EVENT_PROP_TO_NAME) as Array<HydrationEventPropName>) {
    const handler = props[propName];
    if (typeof handler === 'function') {
      handlers[EVENT_PROP_TO_NAME[propName]] = handler as HydrationHandler;
    }
  }

  return handlers;
};

/**
 * 将元素的 `id` 与事件回调合并进水合注册表
 * @description 带回调但缺少有效非空字符串 `id` 时在开发环境告警并跳过；重复 `id` 会在开发环境告警，合并不同事件并将同一事件交由后声明者覆盖；未绑定任何回调的元素不进入注册表
 */
const mergeElement = (registry: Map<string, ElementHandlers>, id: unknown, handlers: ElementHandlers): void => {
  const eventNames = Object.keys(handlers);
  if (eventNames.length === 0) return;
  if (typeof id !== 'string' || id.length === 0) {
    if (__DEV__) {
      console.warn(
        '[retikz] 水合：元素带事件 handler 但缺少 `id`，无法定位挂点——该元素的 handler 被跳过。给它加一个 `id` 即可绑定。',
      );
    }

    return;
  }

  const existing = registry.get(id);
  if (existing === undefined) {
    registry.set(id, handlers);
    return;
  }

  if (__DEV__) {
    console.warn(`[retikz] 水合：重复 id "${id}"——合并各元素的事件 handler，同一事件以后出现者覆盖先出现者。`);
  }

  Object.assign(existing, handlers);
};

/**
 * 从 React DSL 子树收集元素事件回调
 * @description 带 `id` 且声明了 `on<Event>` 的元素会注册为水合事件挂点，`<Scope>` 与普通函数式简写组件会继续递归遍历子元素；带回调但缺少 `id` 时在开发环境告警并跳过，重复 `id` 合并不同事件且同一事件由后声明者覆盖
 */
const visit = (registry: Map<string, ElementHandlers>, children: ReactNode): void => {
  Children.forEach(children, child => {
    if (!isValidElement(child)) return;

    const props = child.props as Record<string, unknown>;
    if (child.type === Fragment) {
      visit(registry, props.children as ReactNode);
      return;
    }

    const handlers = readElementHandlers(props);
    mergeElement(registry, props.id, handlers);
    const name = getDisplayName(child);

    switch (name) {
      case KernelDisplayName.Scope:
        // Scope 容器递归收集子图元的事件
        visit(registry, props.children as ReactNode);
        return;
      case KernelDisplayName.Node:
      case KernelDisplayName.Draw:
      case KernelDisplayName.Path:
      case KernelDisplayName.Coordinate:
        // 叶子图元的子项为 Step / Text / Label，无事件挂点，不继续递归
        return;
    }

    if (typeof child.type === 'function') {
      // 可嵌入复合组件自身的 id 与事件回调已由上方 mergeElement 捕获，内部由复合下沉管线管理，不再展开递归
      // 若组件已标记为可嵌入但缺少 InputEmbedAdapter，解析时会直接抛出异常
      const adapter = resolveInputEmbedAdapter(child.type);
      if (adapter) return;

      // 其余函数式简写或自定义包装组件：同步展开后递归收集带 id 的内核图元
      const expanded = (child.type as (props: unknown) => ReactNode)(props);
      visit(registry, expanded);
    }
  });
};

/**
 * 按元素 `id` 收集 React 子树中的水合事件回调
 * @description 返回 `{ [id]: { click, pointerEnter, ... } }` 映射表供 `<Layout>` 在渲染后绑定事件；带回调但缺少有效非空 `id` 时在开发环境告警并跳过，重复 `id` 会在开发环境告警，合并不同事件并将同一事件交由后声明者覆盖
 * @param children React 子节点树
 * @returns 以图元 `id` 为键的水合事件回调注册表
 * @throws {RetikzReactError} 遇到标记了可嵌入但缺少适配器的组件时抛出
 */
export const collectHydrationHandlers = (children: ReactNode): HydrationHandlers => {
  const registry = new Map<string, ElementHandlers>();
  visit(registry, children);
  return Object.fromEntries(registry);
};
