import type { JsonObject } from '@retikz/foundation';
import type { output as ZodOutput, ZodType } from 'zod';

import type {
  IRGraphRelationRoleTokenRecipe,
  IRGraphRelationStructureTokenOverrides,
  RelationDirection,
} from '../../schemas';

/** Relation role 的主要语义、方向约束与完整基础展示定义 */
export type RelationRoleDefinition = Readonly<{
  /** 开放的 Relation role key */
  role: string;
  /** 面向作者与工具的稳定语义说明 */
  description: string;
  /** 省略 Source direction 时使用的有效方向 */
  defaultDirection: RelationDirection;
  /** role 允许的全部有效方向 */
  allowedDirections: ReadonlyArray<RelationDirection>;
  /** 每个允许方向对应的完整结构 recipe */
  directions: Readonly<Partial<Record<RelationDirection, IRGraphRelationRoleTokenRecipe>>>;
}>;

/** Relation kind 的稳定子类型、方向收窄与稀疏展示定义 */
export type RelationKindDefinition = Readonly<{
  /** 全局唯一的开放 Relation kind key */
  kind: string;
  /** kind 所属的 Relation role */
  role: string;
  /** 面向作者与工具的稳定语义说明 */
  description: string;
  /** kind 覆盖的默认方向 */
  defaultDirection?: RelationDirection;
  /** kind 对所属 role 方向集合的非空收窄 */
  allowedDirections?: ReadonlyArray<RelationDirection>;
  /** 按有效方向提供的稀疏结构 delta */
  directions?: Readonly<Partial<Record<RelationDirection, IRGraphRelationStructureTokenOverrides>>>;
}>;

/**
 * Relation predicate 作者侧的类型安全定义
 * @template TSchema 校验 predicate 参数的 JSON 对象 schema，其输出类型传给结构解析回调
 */
export type InputRelationPredicateDefinition<TSchema extends ZodType<JsonObject>> = Readonly<{
  /** 全局唯一的 predicate definition name */
  name: string;
  /** predicate 所属的 Relation role */
  role: string;
  /** 可选允许的 Relation kind keys；省略表示该 role 的全部 kind */
  kinds?: ReadonlyArray<string>;
  /** 面向作者与工具的稳定语义说明 */
  description: string;
  /** Source params 的 JSON object schema */
  paramsSchema: TSchema;
  /** 根据已校验 Canonical params 解析稀疏结构 delta */
  resolveStructure?: (params: ZodOutput<TSchema>) => IRGraphRelationStructureTokenOverrides;
}>;

/** Relation predicate registry 保存的参数擦除定义 */
export type RelationPredicateDefinition = Omit<
  InputRelationPredicateDefinition<ZodType<JsonObject>>,
  'resolveStructure'
> & {
  /** 仅在 registry 使用此定义自己的 schema 成功解析参数后调用 */
  readonly resolveStructure?: (params: never) => IRGraphRelationStructureTokenOverrides;
};
