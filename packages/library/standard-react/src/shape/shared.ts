import { EVENT_PROP_TO_NAME } from '@retikz/react';

/**
 * 过滤掉图形组件属性中的 React 宿主交互事件字段，仅保留可序列化的图形几何与样式配置
 * @description 宿主交互事件由 `@retikz/react` 在水合阶段绑定，不随图形输入进入标准库 IR
 * @param props 图形组件上声明的原始属性对象
 * @returns 移除交互事件处理器后用于交由图形适配器降级的纯数据属性对象
 */
export const shapeEmbedProps = (props: Readonly<Record<string, unknown>>): unknown =>
  Object.fromEntries(Object.entries(props).filter(([key]) => !(key in EVENT_PROP_TO_NAME)));
