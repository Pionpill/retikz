import type { EntityKindDefinition, EntityPredicateDefinition, EntityRoleDefinition } from '../../contract';
import { RetikzGraphError, RetikzGraphErrorCode } from '../../errors';
import { BUILTIN_ENTITY_ROLE_DEFINITIONS } from './definitions';

/** 按实体角色分组索引的实体子类型注册表 */
export type EntityKindRegistry = ReadonlyMap<string, ReadonlyMap<string, EntityKindDefinition>>;

const duplicateDefinition = (capability: string, key: string): RetikzGraphError =>
  new RetikzGraphError({
    code: RetikzGraphErrorCode.ProviderDefinitionDuplicate,
    message: `${capability} '${key}' is already registered.`,
    details: { capability, key },
  });

const missingDefinition = (capability: string, key: string, availableKeys: Iterable<string>): RetikzGraphError =>
  new RetikzGraphError({
    code: RetikzGraphErrorCode.ProviderDefinitionNotRegistered,
    message: `${capability} '${key}' is not registered.`,
    details: { capability, key, availableKeys: [...availableKeys] },
  });

/**
 * 查询指定实体角色下已注册的子类型定义
 *
 * @param registry 实体子类型注册表
 * @param role 所属实体角色标识
 * @param kind 实体子类型标识
 * @returns 对应的子类型定义；未注册时返回 `undefined`
 */
export const entityKindDefinitionOf = (
  registry: EntityKindRegistry,
  role: string,
  kind: string,
): EntityKindDefinition | undefined => registry.get(role)?.get(kind);

/**
 * 收集全部已注册的实体子类型标识集合，供主题与规则选择器校验使用
 *
 * @param registry 实体子类型注册表
 * @returns 去重后的实体子类型标识集合
 */
export const entityKindKeys = (registry: EntityKindRegistry): ReadonlySet<string> => {
  const keys = new Set<string>();

  for (const kinds of registry.values()) {
    for (const kind of kinds.keys()) keys.add(kind);
  }

  return keys;
};

/**
 * 合并内置与自定义实体角色并构建注册表
 *
 * @param custom 额外注册的自定义实体角色定义列表
 * @returns 按角色标识索引的实体角色注册表
 * @throws {RetikzGraphError} 出现重复角色标识时抛出 `GRAPH_PROVIDER_DEFINITION_DUPLICATE`
 */
export const resolveEntityRoleRegistry = (
  custom: ReadonlyArray<EntityRoleDefinition> | undefined = undefined,
): ReadonlyMap<string, EntityRoleDefinition> => {
  const registry = new Map<string, EntityRoleDefinition>();

  for (const definition of [...BUILTIN_ENTITY_ROLE_DEFINITIONS, ...(custom ?? [])]) {
    if (registry.has(definition.role)) throw duplicateDefinition('entity-role', definition.role);

    registry.set(definition.role, definition);
  }

  return registry;
};

/**
 * 校验自定义实体子类型并按所属角色构建嵌套注册表
 *
 * @param custom 自定义实体子类型定义列表
 * @param roles 已解析的实体角色注册表，用于校验子类型归属
 * @returns 按角色与子类型二级索引的注册表
 * @throws {RetikzGraphError} 所属角色未注册时抛出 `GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED`；同一角色下子类型重复时抛出 `GRAPH_PROVIDER_DEFINITION_DUPLICATE`
 */
export const resolveEntityKindRegistry = (
  custom: ReadonlyArray<EntityKindDefinition> | undefined,
  roles: ReadonlyMap<string, EntityRoleDefinition>,
): EntityKindRegistry => {
  const registry = new Map<string, Map<string, EntityKindDefinition>>();

  for (const definition of custom ?? []) {
    if (!roles.has(definition.role)) {
      throw missingDefinition(`Entity kind '${definition.kind}' parent role`, definition.role, roles.keys());
    }

    const kinds = registry.get(definition.role) ?? new Map<string, EntityKindDefinition>();
    if (kinds.has(definition.kind)) {
      throw new RetikzGraphError({
        code: RetikzGraphErrorCode.ProviderDefinitionDuplicate,
        message: `Entity kind '${definition.kind}' is already registered for role '${definition.role}'.`,
        details: { capability: 'entity-kind', key: definition.kind, reason: `role '${definition.role}'` },
      });
    }

    kinds.set(definition.kind, definition);
    registry.set(definition.role, kinds);
  }

  return registry;
};

/**
 * 校验自定义实体谓词并构建注册表
 *
 * @param custom 自定义实体谓词定义列表
 * @param roles 已解析的实体角色注册表
 * @param kinds 已解析的实体子类型注册表
 * @returns 按谓词名称索引的实体谓词注册表
 * @throws {RetikzGraphError} 所属角色或限定子类型未注册时抛出 `GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED`；谓词名称或限定子类型重复时抛出 `GRAPH_PROVIDER_DEFINITION_DUPLICATE`
 */
export const resolveEntityPredicateRegistry = (
  custom: ReadonlyArray<EntityPredicateDefinition> | undefined,
  roles: ReadonlyMap<string, EntityRoleDefinition>,
  kinds: EntityKindRegistry,
): ReadonlyMap<string, EntityPredicateDefinition> => {
  const registry = new Map<string, EntityPredicateDefinition>();

  for (const definition of custom ?? []) {
    if (!roles.has(definition.role)) {
      throw missingDefinition(`Entity predicate '${definition.name}' parent role`, definition.role, roles.keys());
    }

    const seenKinds = new Set<string>();

    for (const kindKey of definition.kinds ?? []) {
      if (seenKinds.has(kindKey)) throw duplicateDefinition(`Entity predicate '${definition.name}' kind`, kindKey);

      seenKinds.add(kindKey);
      const kind = entityKindDefinitionOf(kinds, definition.role, kindKey);
      if (kind === undefined) {
        throw missingDefinition(
          `Entity predicate '${definition.name}' kind`,
          kindKey,
          kinds.get(definition.role)?.keys() ?? [],
        );
      }
    }

    if (registry.has(definition.name)) throw duplicateDefinition('entity-predicate', definition.name);

    registry.set(definition.name, definition);
  }

  return registry;
};
