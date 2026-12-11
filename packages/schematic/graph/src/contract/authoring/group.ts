import type { IRGroup } from '../../schemas';
import { GRAPH_NAMESPACE, GraphType } from '../../shared';

/** `createGroup` 接收的分组输入参数（省略自动填充的 `namespace` 与 `type`） */
export type GroupCreateOptions = Omit<IRGroup, 'namespace' | 'type'>;

/**
 * 构造一个 Graph 分组组合节点 IR
 *
 * @param input 分组外框、标题区、局部上下文与子节点配置
 * @returns 带 `namespace` 与 `type` 标识的分组 IR 对象
 */
export const createGroup = (input: GroupCreateOptions): IRGroup => ({
  namespace: GRAPH_NAMESPACE,
  type: GraphType.Group,
  ...input,
});
