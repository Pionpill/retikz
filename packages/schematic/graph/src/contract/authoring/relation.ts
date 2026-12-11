import type { infer as ZodInfer } from 'zod';

import type { IRGraphRelation, RelationSchema } from '../../schemas';
import { GRAPH_NAMESPACE, GraphType } from '../../shared';

/** `createRelation` 接收的关系输入参数（省略自动填充的 `namespace` 与 `type`） */
export type RelationCreateOptions = Omit<ZodInfer<typeof RelationSchema>, 'namespace' | 'type'>;

/**
 * 构造一条 Graph 关系 IR 记录
 *
 * @param input 关系的端点、角色、路由与样式配置
 * @returns 带 `namespace` 与 `type` 标识的关系 IR 对象
 */
export const createRelation = (input: RelationCreateOptions): IRGraphRelation => ({
  namespace: GRAPH_NAMESPACE,
  type: GraphType.Relation,
  ...input,
});
