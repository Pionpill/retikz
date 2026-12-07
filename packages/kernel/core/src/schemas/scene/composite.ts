import { NonBlankStringSchema, JsonValueSchema } from '@retikz/foundation';
import { strictObject, object, string } from 'zod';

import type { IRElementParticipation } from './participation';
import { ElementParticipationSchema } from './participation';

/** 组合节点共用的命名空间和类型字段 */
const compositeBaseShape = {
  id: NonBlankStringSchema.optional().describe('Scene-wide declaration address; does not publish composite geometry.'),
  key: string().optional().describe('Sibling identity for reconciliation, defaulting to the string index.'),
  namespace: NonBlankStringSchema.describe('Tier 2 domain namespace that selects the registered definition.'),
  type: NonBlankStringSchema.describe('Composite type name within the namespace.'),
  ...ElementParticipationSchema.shape,
};

/** 校验组合节点的公共字段并拒绝未声明字段 */
export const CompositeBaseSchema = strictObject(compositeBaseShape);

/** 校验组合节点公共字段，并允许领域定义进一步解析的 JSON 扩展字段 */
export const CompositeNodeSchema = object(compositeBaseShape).catchall(JsonValueSchema);

/** 开放复合组件 IR 基类型（宽松形态；各具体组件的精确类型由对应领域 schema 推导） */
export type IRComposite = IRElementParticipation & {
  /** 同父声明身份 */
  key?: string;
  /** 声明的场景操作地址，不发布几何 */
  id?: string;
  /** 复合组件所属的注册命名空间 */
  namespace: string;
  /** 命名空间内用于匹配组件定义的类型标识 */
  type: string;
} & Record<string, unknown>;
