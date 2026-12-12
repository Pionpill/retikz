import type { ReactInputEmbedContext } from '@retikz/react';
import type { AnyInputEmbedAdapter } from '@retikz/vanilla';
import type { FC } from 'react';

/**
 * 挂载了嵌入协议静态元数据的 Layout React 函数组件类型，供 `@retikz/react` 在收集 JSX 树时识别并转换为 Vanilla 嵌入输入
 * @template TProps 组件接受的 React 属性类型
 */
export type LayoutEmbeddableComponent<TProps> = FC<TProps> & {
  /** 静态嵌入标记，指示 JSX 收集器按 Tier 2 嵌入协议处理该组件，将其交给 `inputEmbedAdapter` 转换 */
  isTier2Embeddable: true;
  /** 对应的 Vanilla 嵌入适配器，负责在场景归一化阶段将输入下沉为布局 IR 节点与编译依赖 */
  inputEmbedAdapter: AnyInputEmbedAdapter;
  /** 可选的属性转换工厂，在 JSX 收集时结合当前嵌入上下文将 React 属性组装为适配器所需的 Vanilla 输入对象 */
  createInputEmbedProps?: (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => unknown;
};
