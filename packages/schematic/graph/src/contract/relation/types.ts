import type { JsonObject } from '@retikz/foundation';
import type { output as ZodOutput, ZodType } from 'zod';

import type {
  IRGraphRelationRoleTokenRecipe,
  IRGraphRelationStructureTokenOverrides,
  RelationDirection,
} from '../../schemas';

/** 关系角色的语义说明、方向约束及各方向对应的完整结构定义 */
export type RelationRoleDefinition = Readonly<{
  /** 全局唯一的关系角色标识 */
  role: string;
  /** 面向开发者与工具的语义说明 */
  description: string;
  /** 关系未显式指定 `direction` 时采用的默认方向 */
  defaultDirection: RelationDirection;
  /** 该角色允许使用的语义方向集合 */
  allowedDirections: ReadonlyArray<RelationDirection>;
  /** 每个允许方向对应的完整端点标记与虚线配置 */
  directions: Readonly<Partial<Record<RelationDirection, IRGraphRelationRoleTokenRecipe>>>;
}>;

/** 关系子类型的语义定义、方向收窄与结构增量覆盖 */
export type RelationKindDefinition = Readonly<{
  /** 所属角色内唯一的子类型标识 */
  kind: string;
  /** 归属的关系角色标识 */
  role: string;
  /** 面向开发者与工具的语义说明 */
  description: string;
  /** 覆盖所属角色的默认方向 */
  defaultDirection?: RelationDirection;
  /** 将所属角色的允许方向收窄为更小的非空子集 */
  allowedDirections?: ReadonlyArray<RelationDirection>;
  /** 按有效方向提供的稀疏端点标记或虚线覆盖 */
  directions?: Readonly<Partial<Record<RelationDirection, IRGraphRelationStructureTokenOverrides>>>;
}>;

/**
 * 声明关系谓词时使用的强类型定义
 *
 * @template TSchema 校验谓词参数的 JSON 对象 Schema 类型，其解析输出将传入 `resolveStructure`
 */
export type InputRelationPredicateDefinition<TSchema extends ZodType<JsonObject>> = Readonly<{
  /** 全局唯一的谓词注册名称 */
  name: string;
  /** 归属的关系角色标识 */
  role: string;
  /** 限定适用的关系子类型列表；省略时适用于所属角色下的全部子类型 */
  kinds?: ReadonlyArray<string>;
  /** 面向开发者与工具的语义说明 */
  description: string;
  /** 校验谓词 JSON 参数的 Zod Schema */
  paramsSchema: TSchema;
  /** 根据已通过 `paramsSchema` 校验的参数计算额外的稀疏结构覆盖 */
  resolveStructure?: (params: ZodOutput<TSchema>) => IRGraphRelationStructureTokenOverrides;
}>;

/** 关系谓词注册表内部统一持有的擦除泛型定义 */
export type RelationPredicateDefinition = Omit<
  InputRelationPredicateDefinition<ZodType<JsonObject>>,
  'resolveStructure'
> & {
  /** 在参数通过自身 `paramsSchema` 校验后由注册表调用的结构覆盖回调 */
  readonly resolveStructure?: (params: never) => IRGraphRelationStructureTokenOverrides;
};
