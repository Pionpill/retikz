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

/** 把 Source Entity 与 definitions 确定为 Canonical Entity */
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

/** 把作者 Graph defaults/rules 按层投影到 Entity Source */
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

/** 把 Canonical Entity 与当前 Core Theme rules 确定为有效外观 */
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
