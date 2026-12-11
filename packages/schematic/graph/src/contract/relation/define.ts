import type { JsonObject } from '@retikz/foundation';
import type { ZodType } from 'zod';

import type { RelationKindDefinition, InputRelationPredicateDefinition, RelationRoleDefinition } from './types';

/**
 * 声明一条可供 `GraphDefinitionOptions.relationRoles` 注册的关系角色定义
 *
 * @param definition 关系角色及其方向与结构定义
 * @returns 原样返回传入的定义对象，用于提供类型推断与约束检查
 */
export const defineRelationRole = (definition: RelationRoleDefinition): RelationRoleDefinition => definition;

/**
 * 声明一条可供 `GraphDefinitionOptions.relationKinds` 注册的关系子类型定义
 *
 * @param definition 关系子类型定义
 * @returns 原样返回传入的定义对象，用于提供类型推断与约束检查
 */
export const defineRelationKind = (definition: RelationKindDefinition): RelationKindDefinition => definition;

/**
 * 声明一条可供 `GraphDefinitionOptions.relationPredicates` 注册的类型安全关系谓词定义
 *
 * @template TSchema 校验谓词参数的 JSON 对象 Schema 类型
 * @param definition 关系谓词定义
 * @returns 原样返回传入的定义对象，保留参数 Schema 的精确类型信息
 */
export const defineRelationPredicate = <TSchema extends ZodType<JsonObject>>(
  definition: InputRelationPredicateDefinition<TSchema>,
): InputRelationPredicateDefinition<TSchema> => definition;
