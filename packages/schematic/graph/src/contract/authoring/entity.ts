import type { infer as ZodInfer } from 'zod';

import type { EntitySchema, IRGraphEntity } from '../../schemas';
import { GRAPH_NAMESPACE, GraphType } from '../../shared';

/** `createEntity` 接收的实体输入参数（省略自动填充的 `namespace` 与 `type`） */
export type EntityCreateOptions = Omit<ZodInfer<typeof EntitySchema>, 'namespace' | 'type'>;

/**
 * 构造一条 Graph 实体 IR 记录
 *
 * @param input 实体属性配置
 * @returns 带 `namespace` 与 `type` 标识的实体 IR 对象
 */
export const createEntity = (input: EntityCreateOptions): IRGraphEntity => ({
  namespace: GRAPH_NAMESPACE,
  type: GraphType.Entity,
  ...input,
});
