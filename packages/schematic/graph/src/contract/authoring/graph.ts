import type { IRGraph } from '../../schemas';
import { GRAPH_NAMESPACE, GraphType } from '../../shared';

/** `createGraph` 接收的图根输入参数（省略自动填充的 `namespace` 与 `type`） */
export type GraphCreateOptions = Omit<IRGraph, 'namespace' | 'type'>;

/**
 * 构造一个 Graph 根组合节点 IR
 *
 * @param input 图根作用域属性、局部默认配置、规则与子节点
 * @returns 带 `namespace` 与 `type` 标识的 Graph 根 IR 对象
 */
export const createGraph = (input: GraphCreateOptions): IRGraph => ({
  namespace: GRAPH_NAMESPACE,
  type: GraphType.Graph,
  ...input,
});
