import { mergeGraphicStyle } from '@retikz/core';
import type { JsonObject } from '@retikz/foundation';

import type { GraphThemeResolution, RelationPredicateDefinition } from '../../contract';
import { RetikzGraphError, RetikzGraphErrorCode } from '../../errors';
import type {
  IRGraphRelation,
  IRGraphRelationDefaults,
  IRGraphRelationDefaultsStyle,
  IRGraphRelationRule,
  IRGraphRelationRuleStructure,
  IRGraphRelationStructureTokenOverrides,
} from '../../schemas';
import { GraphRelationStructureTokenOverridesSchema } from '../../schemas';
import {
  mergeGraphDefaults,
  doesGraphSubjectMatchThemeSelector,
  resolveGraphTheme,
  assertGraphThemeSelector,
} from '../theme';
import type {
  CanonicalRelation,
  CanonicalRelationPredicate,
  MergedRelationAppearance,
  MergedRelationStructure,
  RelationAppearanceResolveContext,
  RelationGraphLayerResolveContext,
  RelationResolveContext,
  RelationStructureResolveContext,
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

const resolvePredicate = (
  source: IRGraphRelation,
  definition: RelationPredicateDefinition,
): CanonicalRelationPredicate => {
  try {
    return {
      definition,
      params: definition.paramsSchema.parse(source.predicate?.params ?? {}),
    };
  } catch (cause) {
    throw new RetikzGraphError({
      code: RetikzGraphErrorCode.ResolveInvalid,
      message: `Relation '${source.id}' predicate '${definition.name}' params are invalid.`,
      details: { capability: 'relation-predicate', key: definition.name, nodeId: source.id },
      cause,
    });
  }
};

/**
 * 依据注册表校验关系的角色、子类型、谓词与有效方向，生成规范关系模型
 *
 * @param source 待解析的关系 IR
 * @param context 包含关系角色、子类型与谓词注册表的解析上下文
 * @returns 包含原始输入、已命中定义与有效方向的规范关系
 * @throws {RetikzGraphError} 角色、子类型或谓词未注册时抛出 `GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED`；子类型归属不符、谓词范围不匹配、方向越界或谓词参数校验失败时抛出 `GRAPH_RESOLVE_INVALID`
 */
export const resolveRelation = (source: IRGraphRelation, context: RelationResolveContext): CanonicalRelation => {
  const roleDefinition = requiredDefinition(context.relationRoles, source.role, `Relation '${source.id}' role`);
  const kindDefinition =
    source.kind === undefined
      ? undefined
      : requiredDefinition(context.relationKinds, source.kind, `Relation '${source.id}' kind`);
  if (kindDefinition !== undefined && kindDefinition.role !== source.role) {
    throw new RetikzGraphError({
      code: RetikzGraphErrorCode.ResolveInvalid,
      message: `Relation '${source.id}' kind '${source.kind}' belongs to role '${kindDefinition.role}', not '${source.role}'.`,
      details: { capability: 'relation-kind', key: source.kind, nodeId: source.id },
    });
  }

  const predicateDefinition =
    source.predicate === undefined
      ? undefined
      : requiredDefinition(context.relationPredicates, source.predicate.name, `Relation '${source.id}' predicate`);
  if (predicateDefinition !== undefined) {
    const kindAllowed =
      predicateDefinition.kinds === undefined ||
      predicateDefinition.kinds.length === 0 ||
      (source.kind !== undefined && predicateDefinition.kinds.includes(source.kind));
    if (predicateDefinition.role !== source.role || !kindAllowed) {
      throw new RetikzGraphError({
        code: RetikzGraphErrorCode.ResolveInvalid,
        message: `Relation '${source.id}' predicate '${predicateDefinition.name}' does not allow role '${source.role}' and kind '${source.kind ?? ''}'.`,
        details: { capability: 'relation-predicate', key: predicateDefinition.name, nodeId: source.id },
      });
    }
  }

  const allowedDirections = kindDefinition?.allowedDirections ?? roleDefinition.allowedDirections;
  const effectiveDirection = source.direction ?? kindDefinition?.defaultDirection ?? roleDefinition.defaultDirection;
  if (!allowedDirections.includes(effectiveDirection)) {
    throw new RetikzGraphError({
      code: RetikzGraphErrorCode.ResolveInvalid,
      message: `Relation '${source.id}' direction '${effectiveDirection}' is not allowed by its role and kind.`,
      details: { capability: 'relation-direction', key: effectiveDirection, nodeId: source.id },
    });
  }

  return {
    source,
    roleDefinition,
    kindDefinition,
    ...(predicateDefinition === undefined ? {} : { predicate: resolvePredicate(source, predicateDefinition) }),
    effectiveDirection,
  };
};

const applyStructure = (
  structure: MergedRelationStructure,
  override: IRGraphRelationStructureTokenOverrides | undefined,
): MergedRelationStructure => ({
  sourceMarker: override?.sourceMarker ?? structure.sourceMarker,
  targetMarker: override?.targetMarker ?? structure.targetMarker,
  dashPattern: override?.dashPattern ?? structure.dashPattern,
});

const resolvePredicateStructure = (relation: CanonicalRelation): IRGraphRelationStructureTokenOverrides | undefined => {
  const predicate = relation.predicate;
  const callback = predicate?.definition.resolveStructure;
  if (predicate === undefined || callback === undefined) return undefined;

  try {
    // registry 擦除了各定义的泛型；params 已由同一 definition.paramsSchema 解析
    const resolveParsed = callback as (params: JsonObject) => IRGraphRelationStructureTokenOverrides;
    const structure = resolveParsed(predicate.params);
    if (Object.keys(structure).length === 0) {
      throw new RetikzGraphError({
        code: RetikzGraphErrorCode.ResolveInvalid,
        message: 'Relation structure overrides require at least one field.',
        details: { capability: 'relation-predicate', key: predicate.definition.name },
      });
    }

    // 回调保证对象结构；标记尺寸、开放名称与虚线值域仍需在计算结果产生后检查
    const fields = GraphRelationStructureTokenOverridesSchema.shape;
    if (structure.sourceMarker !== undefined) fields.sourceMarker.parse(structure.sourceMarker);
    if (structure.targetMarker !== undefined) fields.targetMarker.parse(structure.targetMarker);
    if (structure.dashPattern !== undefined) fields.dashPattern.parse(structure.dashPattern);

    return structure;
  } catch (cause) {
    throw new RetikzGraphError({
      code: RetikzGraphErrorCode.ProviderDefinitionCallbackFailed,
      message: `relation-predicate '${predicate.definition.name}' structure resolution failed.`,
      details: { capability: 'relation-predicate', key: predicate.definition.name },
      cause,
    });
  }
};

const relationSubject = (relation: CanonicalRelation) => ({
  role: relation.source.role,
  ...(relation.source.kind === undefined ? {} : { kind: relation.source.kind }),
  ...(relation.source.status === undefined ? {} : { status: relation.source.status }),
  ...(relation.predicate === undefined
    ? {}
    : { predicate: { name: relation.predicate.definition.name, params: relation.predicate.params } }),
  direction: relation.effectiveDirection,
});

const selectorContextOf = (context: RelationResolveContext) => ({
  member: 'Relation' as const,
  roles: context.relationRoles,
  kinds: context.relationKinds,
  predicates: context.relationPredicates,
});

const resolveRelationThemeStructure = (
  relation: CanonicalRelation,
  context: RelationStructureResolveContext,
  graphTheme: GraphThemeResolution,
): IRGraphRelationRuleStructure | undefined => {
  const selectorContext = selectorContextOf(context);
  const subject = relationSubject(relation);
  let structure: IRGraphRelationRuleStructure | undefined;

  for (const rule of graphTheme.rules) {
    if (rule.type !== 'relation') continue;

    assertGraphThemeSelector(rule.selector, selectorContext);
    if (doesGraphSubjectMatchThemeSelector(rule.selector, subject) && rule.structure !== undefined) {
      structure = rule.structure;
    }
  }

  return structure;
};

/** 按角色、子类型、谓词回调与主题规则顺序合并关系的完整端点标记与虚线结构 */
const relationStructure = (
  relation: CanonicalRelation,
  context: RelationStructureResolveContext,
  graphTheme: GraphThemeResolution,
): MergedRelationStructure => {
  const roleStructure = relation.roleDefinition.directions[relation.effectiveDirection];
  if (roleStructure === undefined) {
    throw new RetikzGraphError({
      code: RetikzGraphErrorCode.ResolveInvalid,
      message: `Relation '${relation.source.id}' role has no structure for direction '${relation.effectiveDirection}'.`,
      details: { capability: 'relation-role-structure', key: relation.effectiveDirection, nodeId: relation.source.id },
    });
  }

  const kindStructure = relation.kindDefinition?.directions?.[relation.effectiveDirection];

  return applyStructure(
    applyStructure(applyStructure(roleStructure, kindStructure), resolvePredicateStructure(relation)),
    resolveRelationThemeStructure(relation, context, graphTheme),
  );
};

const mergeRelationAppearance = (
  current: MergedRelationAppearance | undefined,
  override: IRGraphRelationDefaults | undefined,
): MergedRelationAppearance =>
  mergeGraphDefaults(
    current === undefined ? undefined : { relation: current },
    override === undefined ? undefined : { relation: override },
  )?.relation ?? {};

const relationRuleAppearance = (rule: IRGraphRelationRule): IRGraphRelationDefaults => ({
  ...(rule.style === undefined ? {} : { style: rule.style }),
  ...(rule.sourceMarker === undefined ? {} : { sourceMarker: rule.sourceMarker }),
  ...(rule.targetMarker === undefined ? {} : { targetMarker: rule.targetMarker }),
  ...(rule.labelTextForeground === undefined ? {} : { labelTextForeground: rule.labelTextForeground }),
  ...(rule.labelFont === undefined ? {} : { labelFont: rule.labelFont }),
  ...(rule.labelOpacity === undefined ? {} : { labelOpacity: rule.labelOpacity }),
});

const resolveRelationAuthorAppearance = (
  relation: CanonicalRelation,
  context: RelationGraphLayerResolveContext,
): MergedRelationAppearance => {
  const selectorContext = selectorContextOf(context);
  const subject = relationSubject(relation);
  let appearance: MergedRelationAppearance = {};

  for (const layer of context.layers) {
    appearance = mergeRelationAppearance(appearance, layer.defaults?.relation);

    for (const rule of layer.rules ?? []) {
      if (rule.type !== 'relation') continue;

      assertGraphThemeSelector(rule.selector, selectorContext);
      if (doesGraphSubjectMatchThemeSelector(rule.selector, subject)) {
        appearance = mergeRelationAppearance(appearance, relationRuleAppearance(rule));
      }
    }
  }

  return appearance;
};

const resolveRelationAuthorStructure = (
  relation: CanonicalRelation,
  context: RelationGraphLayerResolveContext,
): IRGraphRelationRuleStructure | undefined => {
  const selectorContext = selectorContextOf(context);
  const subject = relationSubject(relation);
  let structure: IRGraphRelationRuleStructure | undefined;

  for (const layer of context.layers) {
    for (const rule of layer.rules ?? []) {
      if (rule.type !== 'relation') continue;

      assertGraphThemeSelector(rule.selector, selectorContext);
      if (doesGraphSubjectMatchThemeSelector(rule.selector, subject) && rule.structure !== undefined) {
        structure = rule.structure;
      }
    }
  }

  return structure;
};

const relationSourceAppearanceOf = (source: IRGraphRelation): IRGraphRelationDefaults => {
  const style = source.style;
  const sourceStyle: IRGraphRelationDefaultsStyle | undefined =
    style === undefined
      ? undefined
      : {
          color: style.color,
          stroke: style.stroke,
          strokeWidth: style.strokeWidth,
          opacity: style.opacity,
          shadow: style.shadow,
          blendMode: style.blendMode,
          lineCap: style.lineCap,
          lineJoin: style.lineJoin,
          dashOffset: style.dashOffset,
        };

  return {
    ...(sourceStyle === undefined ? {} : { style: sourceStyle }),
    ...(source.sourceMarker === undefined ? {} : { sourceMarker: source.sourceMarker }),
    ...(source.targetMarker === undefined ? {} : { targetMarker: source.targetMarker }),
    ...(source.labelTextForeground === undefined ? {} : { labelTextForeground: source.labelTextForeground }),
    ...(source.labelFont === undefined ? {} : { labelFont: source.labelFont }),
    ...(source.labelOpacity === undefined ? {} : { labelOpacity: source.labelOpacity }),
  };
};

/**
 * 将祖先作用域的默认配置与匹配规则按继承顺序投影到关系 IR 中，关系自身的显式字段保持最高优先级
 *
 * @param relation 已解析的规范关系
 * @param context 包含注册表与由外向内配置层的投影上下文
 * @returns 合并局部默认配置与规则后的关系 IR；若无任何有效覆盖则直接返回原 `relation.source`
 * @throws {RetikzGraphError} 规则选择器引用未注册键时抛出 `GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED`
 */
export const projectRelationGraphLayers = (
  relation: CanonicalRelation,
  context: RelationGraphLayerResolveContext,
): IRGraphRelation => {
  const authorAppearance = resolveRelationAuthorAppearance(relation, context);
  const authorStructure = resolveRelationAuthorStructure(relation, context);
  if (Object.keys(authorAppearance).length === 0 && authorStructure === undefined) return relation.source;

  const projected = mergeRelationAppearance(authorAppearance, relationSourceAppearanceOf(relation.source));
  const style = mergeGraphicStyle<NonNullable<IRGraphRelation['style']>>(
    projected.style,
    authorStructure === undefined ? undefined : { dashPattern: authorStructure.dashPattern },
    relation.source.style,
  );

  return {
    ...relation.source,
    ...(projected.sourceMarker === undefined ? {} : { sourceMarker: projected.sourceMarker }),
    ...(projected.targetMarker === undefined ? {} : { targetMarker: projected.targetMarker }),
    ...(projected.labelTextForeground === undefined ? {} : { labelTextForeground: projected.labelTextForeground }),
    ...(projected.labelFont === undefined ? {} : { labelFont: projected.labelFont }),
    ...(projected.labelOpacity === undefined ? {} : { labelOpacity: projected.labelOpacity }),
    ...(Object.keys(style).length === 0 ? {} : { style }),
  };
};

const resolveRelationStroke = (
  appearance: MergedRelationAppearance,
  sourceAppearance: IRGraphRelationDefaults,
): MergedRelationAppearance => {
  const sourceStroke = sourceAppearance.style?.stroke;
  const stroke = appearance.style?.stroke;
  const color = appearance.style?.color;
  if (sourceStroke !== undefined || stroke !== 'currentColor' || typeof color !== 'string') {
    return appearance;
  }

  return { ...appearance, style: { ...appearance.style, stroke: color } };
};

/** 按当前主题规则与关系自身显式覆盖计算最终有效外观 */
const relationAppearance = (
  relation: CanonicalRelation,
  context: RelationAppearanceResolveContext,
  graphTheme: GraphThemeResolution,
): MergedRelationAppearance => {
  const selectorContext = selectorContextOf(context);
  const subject = relationSubject(relation);
  let appearance: MergedRelationAppearance = graphTheme.defaults.relation ?? {};

  for (const rule of graphTheme.rules) {
    if (rule.type !== 'relation') continue;

    assertGraphThemeSelector(rule.selector, selectorContext);
    if (doesGraphSubjectMatchThemeSelector(rule.selector, subject)) {
      appearance = mergeRelationAppearance(appearance, relationRuleAppearance(rule));
    }
  }

  const sourceAppearance = relationSourceAppearanceOf(relation.source);

  return resolveRelationStroke(mergeRelationAppearance(appearance, sourceAppearance), sourceAppearance);
};

/**
 * 依据当前主题与注册表解析关系的最终端点标记与虚线结构
 *
 * @param relation 已解析的规范关系
 * @param context 包含当前主题、主题定义与语义注册表的上下文
 * @returns 合并后的关系完整结构配置
 * @throws {RetikzGraphError} 主题或选择器键未注册时抛出 `GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED`；谓词结构回调失败或返回无效覆盖时抛出 `GRAPH_PROVIDER_DEFINITION_CALLBACK_FAILED`
 */
export const resolveRelationStructure = (relation: CanonicalRelation, context: RelationStructureResolveContext) =>
  relationStructure(relation, context, resolveGraphTheme(context.theme, context.graphThemeDefinitions));

/**
 * 依据当前主题与注册表解析关系的最终路径样式、端标外观与标签样式
 *
 * @param relation 已解析的规范关系
 * @param context 包含当前主题、主题定义与语义注册表的上下文
 * @returns 合并后的关系有效外观配置
 * @throws {RetikzGraphError} 主题或选择器键未注册时抛出 `GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED`
 */
export const resolveRelationAppearance = (relation: CanonicalRelation, context: RelationAppearanceResolveContext) =>
  relationAppearance(relation, context, resolveGraphTheme(context.theme, context.graphThemeDefinitions));

/**
 * 在单次主题解析中同时计算关系绘制所需的完整结构与有效外观
 *
 * @param relation 已解析的规范关系
 * @param context 包含当前主题、主题定义与语义注册表的上下文
 * @returns 包含 `structure` 与 `appearance` 的绘制配置对象
 * @throws {RetikzGraphError} 主题或选择器键未注册时抛出 `GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED`；谓词结构回调失败时抛出 `GRAPH_PROVIDER_DEFINITION_CALLBACK_FAILED`
 */
export const resolveRelationDrawing = (relation: CanonicalRelation, context: RelationAppearanceResolveContext) => {
  const theme = resolveGraphTheme(context.theme, context.graphThemeDefinitions);
  return {
    structure: relationStructure(relation, context, theme),
    appearance: relationAppearance(relation, context, theme),
  };
};
