import type { JsonObject } from '@retikz/foundation';
import type { ZodType } from 'zod';

import type {
  EntityKindDefinition,
  EntityPredicateDefinition,
  InputEntityPredicateDefinition,
  EntityRoleDefinition,
} from './types';

/**
 * 声明一条可供 `GraphDefinitionOptions.entityRoles` 注册的实体角色定义
 *
 * @param definition 实体角色及其几何结构定义
 * @returns 原样返回传入的定义对象，用于提供类型推断与约束检查
 */
export const defineEntityRole = (definition: EntityRoleDefinition): EntityRoleDefinition => definition;

/**
 * 声明一条可供 `GraphDefinitionOptions.entityKinds` 注册的实体子类型定义
 *
 * @param definition 实体子类型定义
 * @returns 原样返回传入的定义对象，用于提供类型推断与约束检查
 */
export const defineEntityKind = (definition: EntityKindDefinition): EntityKindDefinition => definition;

/**
 * 声明一条可供 `GraphDefinitionOptions.entityPredicates` 注册的类型安全实体谓词定义
 *
 * @template TSchema 校验谓词参数的 JSON 对象 Schema 类型
 * @param definition 实体谓词定义
 * @returns 原样返回传入的定义对象，并适配为注册表可接收的谓词定义类型
 */
export const defineEntityPredicate = <TSchema extends ZodType<JsonObject>>(
  definition: InputEntityPredicateDefinition<TSchema>,
): EntityPredicateDefinition => definition;
