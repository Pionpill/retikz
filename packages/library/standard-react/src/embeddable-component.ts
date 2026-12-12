import type { ReactInputEmbedContext } from '@retikz/react';
import type { AnyInputEmbedAdapter } from '@retikz/vanilla';
import type { FC } from 'react';

/**
 * 附带标准库嵌入适配器静态字段的 React 声明式组件类型
 * @description `@retikz/react` 在收集场景树时会读取该类型上的静态元信息，将组件 props 与子元素转换为标准库对应的底层复合图元输入，而非按普通 DOM 组件渲染
 * @template TProps 组件接受的 React 属性类型
 */
export type StandardEmbeddableComponent<TProps> = FC<TProps> & {
  /** 标识该组件应由 `@retikz/react` 场景收集器按高层复合组件进行嵌入处理 */
  isTier2Embeddable: true;
  /** 负责将收集后的标准库输入降级为核心图元与 Provider 依赖的 `InputEmbed` 适配器 */
  inputEmbedAdapter: AnyInputEmbedAdapter;
  /**
   * 可选的属性预处理钩子，在交由 `inputEmbedAdapter` 处理前收集 JSX 子元素、语义标记组件及嵌套的绘图节点
   * @param props 当前 React 元素上声明的原始属性对象
   * @param context 当前嵌入节点的场景收集上下文，提供用于生成稳定子标识的上下文 `id`
   * @returns 转换后可交由 `inputEmbedAdapter` 消费的结构化输入数据
   */
  createInputEmbedProps?: (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => unknown;
};
