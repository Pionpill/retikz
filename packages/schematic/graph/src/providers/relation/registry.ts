import type { RelationKindDefinition, RelationPredicateDefinition, RelationRoleDefinition } from '../../contract';
import { RetikzGraphError, RetikzGraphErrorCode } from '../../errors';
import type { RelationDirection } from '../../schemas';
import { BUILTIN_RELATION_ROLE_DEFINITIONS } from './definitions';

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

const conflictingDefinition = (capability: string, key: string, reason: string): RetikzGraphError =>
  new RetikzGraphError({
    code: RetikzGraphErrorCode.ProviderDefinitionConflict,
    message: `${capability} '${key}' ${reason}`,
    details: { capability, key, reason },
  });

const uniqueDirections = (
  capability: string,
  key: string,
  directions: ReadonlyArray<RelationDirection>,
): ReadonlySet<RelationDirection> => {
  if (directions.length === 0) throw conflictingDefinition(capability, key, 'requires at least one direction.');

  const unique = new Set(directions);
  if (unique.size !== directions.length) throw duplicateDefinition(`${capability} direction`, key);

  return unique;
};

/**
 * 合并内置与自定义关系角色并构建注册表，同时校验允许方向、默认方向与各方向结构定义的一致性
 *
 * @param custom 额外注册的自定义关系角色定义列表
 * @returns 按角色标识索引的关系角色注册表
 * @throws {RetikzGraphError} 角色或方向重复时抛出 `GRAPH_PROVIDER_DEFINITION_DUPLICATE`；允许方向为空、默认方向越界或方向结构表与允许方向不一致时抛出 `GRAPH_PROVIDER_DEFINITION_CONFLICT`
 */
export const resolveRelationRoleRegistry = (
  custom: ReadonlyArray<RelationRoleDefinition> | undefined = undefined,
): ReadonlyMap<string, RelationRoleDefinition> => {
  const registry = new Map<string, RelationRoleDefinition>();

  for (const definition of [...BUILTIN_RELATION_ROLE_DEFINITIONS, ...(custom ?? [])]) {
    if (registry.has(definition.role)) throw duplicateDefinition('relation-role', definition.role);

    const allowed = uniqueDirections('Relation role', definition.role, definition.allowedDirections);
    if (!allowed.has(definition.defaultDirection)) {
      throw conflictingDefinition(
        'Relation role',
        definition.role,
        `default direction '${definition.defaultDirection}' is not allowed.`,
      );
    }

    for (const direction of allowed) {
      if (definition.directions[direction] === undefined) {
        throw conflictingDefinition('Relation role', definition.role, `does not define direction '${direction}'.`);
      }
    }

    for (const direction of Object.keys(definition.directions) as Array<RelationDirection>) {
      if (!allowed.has(direction)) {
        throw conflictingDefinition('Relation role', definition.role, `defines unsupported direction '${direction}'.`);
      }
    }

    registry.set(definition.role, definition);
  }

  return registry;
};

/**
 * 校验自定义关系子类型并构建注册表，确保方向收窄与结构覆盖均落在所属角色允许范围内
 *
 * @param custom 自定义关系子类型定义列表
 * @param roles 已解析的关系角色注册表
 * @returns 按子类型标识索引的关系子类型注册表
 * @throws {RetikzGraphError} 子类型重复时抛出 `GRAPH_PROVIDER_DEFINITION_DUPLICATE`；所属角色未注册时抛出 `GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED`；方向收窄、默认方向或方向结构表越界时抛出 `GRAPH_PROVIDER_DEFINITION_CONFLICT`
 */
export const resolveRelationKindRegistry = (
  custom: ReadonlyArray<RelationKindDefinition> | undefined,
  roles: ReadonlyMap<string, RelationRoleDefinition>,
): ReadonlyMap<string, RelationKindDefinition> => {
  const registry = new Map<string, RelationKindDefinition>();

  for (const definition of custom ?? []) {
    if (registry.has(definition.kind)) throw duplicateDefinition('relation-kind', definition.kind);

    const role = roles.get(definition.role);
    if (role === undefined) {
      throw missingDefinition(`Relation kind '${definition.kind}' parent role`, definition.role, roles.keys());
    }

    const roleAllowed = new Set(role.allowedDirections);
    const effectiveAllowed = definition.allowedDirections ?? role.allowedDirections;
    const allowed = uniqueDirections('Relation kind', definition.kind, effectiveAllowed);

    for (const direction of allowed) {
      if (!roleAllowed.has(direction)) {
        throw conflictingDefinition(
          'Relation kind',
          definition.kind,
          `direction '${direction}' is not allowed by role '${definition.role}'.`,
        );
      }
    }

    const defaultDirection = definition.defaultDirection ?? role.defaultDirection;
    if (!allowed.has(defaultDirection)) {
      throw conflictingDefinition(
        'Relation kind',
        definition.kind,
        `default direction '${defaultDirection}' is not allowed.`,
      );
    }

    for (const direction of Object.keys(definition.directions ?? {}) as Array<RelationDirection>) {
      if (!allowed.has(direction)) {
        throw conflictingDefinition('Relation kind', definition.kind, `defines unsupported direction '${direction}'.`);
      }
    }

    registry.set(definition.kind, definition);
  }

  return registry;
};

/**
 * 校验自定义关系谓词并构建注册表
 *
 * @param custom 自定义关系谓词定义列表
 * @param roles 已解析的关系角色注册表
 * @param kinds 已解析的关系子类型注册表
 * @returns 按谓词名称索引的关系谓词注册表
 * @throws {RetikzGraphError} 谓词名或限定子类型重复时抛出 `GRAPH_PROVIDER_DEFINITION_DUPLICATE`；所属角色或子类型未注册时抛出 `GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED`；限定子类型归属与谓词角色不一致时抛出 `GRAPH_PROVIDER_DEFINITION_CONFLICT`
 */
export const resolveRelationPredicateRegistry = (
  custom: ReadonlyArray<RelationPredicateDefinition> | undefined,
  roles: ReadonlyMap<string, RelationRoleDefinition>,
  kinds: ReadonlyMap<string, RelationKindDefinition>,
): ReadonlyMap<string, RelationPredicateDefinition> => {
  const registry = new Map<string, RelationPredicateDefinition>();

  for (const definition of custom ?? []) {
    if (registry.has(definition.name)) throw duplicateDefinition('relation-predicate', definition.name);
    if (!roles.has(definition.role)) {
      throw missingDefinition(`Relation predicate '${definition.name}' parent role`, definition.role, roles.keys());
    }

    const seenKinds = new Set<string>();

    for (const kindKey of definition.kinds ?? []) {
      if (seenKinds.has(kindKey)) throw duplicateDefinition(`Relation predicate '${definition.name}' kind`, kindKey);

      seenKinds.add(kindKey);
      const kind = kinds.get(kindKey);
      if (kind === undefined) {
        throw missingDefinition(`Relation predicate '${definition.name}' kind`, kindKey, kinds.keys());
      }

      if (kind.role !== definition.role) {
        throw conflictingDefinition(
          `Relation predicate '${definition.name}' kind`,
          kindKey,
          `belongs to role '${kind.role}', not '${definition.role}'.`,
        );
      }
    }

    registry.set(definition.name, definition);
  }

  return registry;
};
