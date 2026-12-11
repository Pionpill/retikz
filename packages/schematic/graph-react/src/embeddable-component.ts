import type { ReactInputEmbedContext } from '@retikz/react';
import type { AnyInputEmbedAdapter } from '@retikz/vanilla';
import type { FC } from 'react';

/**
 * 可被 `@retikz/react` 场景收集器直接识别的 Graph 嵌入组件类型
 *
 * @template TProps React 组件接收的属性类型
 */
export type GraphEmbeddableComponent<TProps> = FC<TProps> & {
  /** 声明该组件遵循 Tier 2 嵌入收集协议 */
  isTier2Embeddable: true;
  /** 将收集到的配置下沉为 Graph IR 与依赖贡献的 Vanilla 适配器 */
  inputEmbedAdapter: AnyInputEmbedAdapter;
  /** 将 JSX 属性与子节点转换为适配器输入的可选钩子 */
  createInputEmbedProps?: (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => unknown;
};
