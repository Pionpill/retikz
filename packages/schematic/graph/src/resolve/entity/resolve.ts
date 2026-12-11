import type { EntityPredicateDefinition } from '../../contract';
import { RetikzGraphError, RetikzGraphErrorCode } from '../../errors';
import type { EntityKindRegistry } from '../../providers';
import { entityKindDefinitionOf, entityKindKeys } from '../../providers';
import type { IRGraphEntity, IRGraphEntityDefaults, IRGraphEntityRule } from '../../schemas';
import type { CanonicalSelectorSubject } from '../theme';
import {
  mergeGraphDefaults,
  doesGraphSubjectMatchThemeSelector,
  resolveGraphTheme,
  assertGraphThemeSelector,
} from '../theme';
import type {
  CanonicalEntity,
  CanonicalEntityPredicate,
  MergedEntityAppearance,
  EntityAppearanceResolveContext,
  EntityGraphLayerResolveContext,
  EntityResolveContext,
} from './types';

const requiredDefinition = <T>(registry: ReadonlyMap<string, T>, key: string, capability: string): T => {
  const definition = registry.get(key);
  if (definition !== undefined) return definition;

  throw new RetikzGraphError({
    code: RetikzGraphErrorCode.ProviderDefinitionNotRegistered,
    message: `${capability} '${key}' is not registered.`,
    details: { capability, key, availableKeys: [...registry.keys()] },
  });
};

const requiredEntityKindDefinition = (registry: EntityKindRegistry, role: string, kind: string, capability: string) => {
  const definition = entityKindDefinitionOf(registry, role, kind);
  if (definition !== undefined) return definition;

  throw new RetikzGraphError({
    code: RetikzGraphErrorCode.ProviderDefinitionNotRegistered,
    message: `${capability} '${kind}' is not registered for role '${role}'.`,
    details: {
      capability: 'entity-kind',
      key: kind,
      reason: `role '${role}'`,
      availableKeys: [...(registry.get(role)?.keys() ?? [])],
    },
  });
};

const resolvePredicate = (source: IRGraphEntity, definition: EntityPredicateDefinition): CanonicalEntityPredicate => {
  try {
    return {
      definition,
      params: definition.paramsSchema.parse(source.predicate?.params ?? {}),
    };
  } catch (cause) {
    throw new RetikzGraphError({
      code: RetikzGraphErrorCode.ResolveInvalid,
      message: `Entity '${source.id}' predicate '${definition.name}' params are invalid.`,
      details: { capability: 'entity-predicate', key: definition.name, nodeId: source.id },
      cause,
    });
  }
};

/**
 * 依据注册表校验实体的角色、子类型与谓词约束，生成规范实体模型
 *
 * @param source 待解析的实体 IR
 * @param context 包含实体角色、子类型与谓词注册表的解析上下文
 * @returns 包含原始输入与已命中定义的规范实体
 * @throws {RetikzGraphError} 角色、子类型或谓词未注册时抛出 `GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED`；谓词适用范围不匹配或参数校验失败时抛出 `GRAPH_RESOLVE_INVALID`
 */
export const resolveEntity = (source: IRGraphEntity, context: EntityResolveContext): CanonicalEntity => {
  const roleDefinition = requiredDefinition(context.entityRoles, source.role, `Entity '${source.id}' role`);
  const kindDefinition =
    source.kind === undefined
      ? undefined
      : requiredEntityKindDefinition(context.entityKinds, source.role, source.kind, `Entity '${source.id}' kind`);
  const predicateDefinition =
    source.predicate === undefined
      ? undefined
      : requiredDefinition(context.entityPredicates, source.predicate.name, `Entity '${source.id}' predicate`);
  if (predicateDefinition !== undefined) {
    const kindAllowed =
      predicateDefinition.kinds === undefined ||
      predicateDefinition.kinds.length === 0 ||
      (source.kind !== undefined && predicateDefinition.kinds.includes(source.kind));
    if (predicateDefinition.role !== source.role || !kindAllowed) {
      throw new RetikzGraphError({
        code: RetikzGraphErrorCode.ResolveInvalid,
        message: `Entity '${source.id}' predicate '${predicateDefinition.name}' does not allow role '${source.role}' and kind '${source.kind ?? ''}'.`,
        details: { capability: 'entity-predicate', key: predicateDefinition.name, nodeId: source.id },
      });
    }
  }

  return {
    source,
    roleDefinition,
    kindDefinition,
    ...(predicateDefinition === undefined ? {} : { predicate: resolvePredicate(source, predicateDefinition) }),
  };
};

const mergeEntityAppearance = (
  current: MergedEntityAppearance | undefined,
  override: IRGraphEntityDefaults | undefined,
): MergedEntityAppearance =>
  mergeGraphDefaults(
    current === undefined ? undefined : { entity: current },
    override === undefined ? undefined : { entity: override },
  )?.entity ?? {};

const sourceAppearanceOf = (source: IRGraphEntity): IRGraphEntityDefaults => ({
  ...(source.style === undefined ? {} : { style: source.style }),
  ...(source.layout === undefined ? {} : { layout: source.layout }),
});

const selectorContextOf = (context: EntityResolveContext) => ({
  member: 'Entity' as const,
  roles: context.entityRoles,
  kinds: entityKindKeys(context.entityKinds),
  predicates: context.entityPredicates,
});

const entitySubjectOf = (entity: CanonicalEntity) => ({
  role: entity.source.role,
  ...(entity.source.kind === undefined ? {} : { kind: entity.source.kind }),
  ...(entity.source.status === undefined ? {} : { status: entity.source.status }),
  ...(entity.predicate === undefined
    ? {}
    : { predicate: { name: entity.predicate.definition.name, params: entity.predicate.params } }),
});

const matchingEntityRule = (rule: IRGraphEntityRule, subject: CanonicalSelectorSubject): MergedEntityAppearance =>
  rule.style === undefined || !doesGraphSubjectMatchThemeSelector(rule.selector, subject) ? {} : { style: rule.style };

const resolveEntityAuthorAppearance = (
  entity: CanonicalEntity,
  context: EntityGraphLayerResolveContext,
): MergedEntityAppearance => {
  const selectorContext = selectorContextOf(context);
  const subject = entitySubjectOf(entity);
  let appearance: MergedEntityAppearance = {};

  for (const layer of context.layers) {
    appearance = mergeEntityAppearance(appearance, layer.defaults?.entity);

    for (const rule of layer.rules ?? []) {
      if (rule.type !== 'entity') continue;
      assertGraphThemeSelector(rule.selector, selectorContext);
      appearance = mergeEntityAppearance(appearance, matchingEntityRule(rule, subject));
    }
  }

  return appearance;
};

/**
 * 将祖先作用域的默认配置与匹配规则按继承顺序投影到实体 IR 中，实体自身的显式样式与布局仍保持最高优先级
 *
 * @param entity 已解析的规范实体
 * @param context 包含注册表与由外向内配置层的投影上下文
 * @returns 合并局部默认配置与规则后的实体 IR；若无任何有效覆盖则直接返回原 `entity.source`
 * @throws {RetikzGraphError} 规则选择器引用了未注册的角色、子类型或谓词键时抛出 `GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED`
 */
export const projectEntityGraphLayers = (
  entity: CanonicalEntity,
  context: EntityGraphLayerResolveContext,
): IRGraphEntity => {
  const authorAppearance = resolveEntityAuthorAppearance(entity, context);
  if (Object.keys(authorAppearance).length === 0) return entity.source;

  const projected = mergeEntityAppearance(authorAppearance, sourceAppearanceOf(entity.source));

  return {
    ...entity.source,
    ...(projected.style === undefined ? {} : { style: projected.style }),
    ...(projected.layout === undefined ? {} : { layout: projected.layout }),
  };
};

/**
 * 按当前 Core Theme、Graph 主题规则与实体自身覆盖的顺序计算实体的最终有效外观
 *
 * @param entity 已解析的规范实体
 * @param context 包含当前主题、主题定义与语义注册表的解析上下文
 * @returns 合并后的实体样式与布局配置
 * @throws {RetikzGraphError} 主题未注册或规则选择器引用未注册键时抛出 `GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED`
 */
export const resolveEntityAppearance = (
  entity: CanonicalEntity,
  context: EntityAppearanceResolveContext,
): MergedEntityAppearance => {
  const graphTheme = resolveGraphTheme(context.theme, context.graphThemeDefinitions);
  const selectorContext = selectorContextOf(context);
  const subject = entitySubjectOf(entity);
  let appearance: MergedEntityAppearance = graphTheme.defaults.entity ?? {};

  for (const rule of graphTheme.rules) {
    if (rule.type !== 'entity') continue;
    assertGraphThemeSelector(rule.selector, selectorContext);
    appearance = mergeEntityAppearance(appearance, matchingEntityRule(rule, subject));
  }

  return mergeEntityAppearance(appearance, sourceAppearanceOf(entity.source));
};
