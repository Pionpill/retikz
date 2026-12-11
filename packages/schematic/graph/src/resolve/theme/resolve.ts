import { mergeGraphicStyle } from '@retikz/core';
import type { CanonicalTheme } from '@retikz/core';
import type { JsonObject, JsonValue } from '@retikz/foundation';
import { mergeProperties } from '@retikz/foundation';

import type { GraphThemeDefinition, GraphThemeResolution } from '../../contract';
import { RetikzGraphError, RetikzGraphErrorCode } from '../../errors';
import { getDefaultGraphThemePreset } from '../../providers';
import type {
  IRGraphDefaults,
  IRGraphEntityDefaults,
  IRGraphEntityDefaultsLayout,
  IRGraphEntityDefaultsStyle,
  IRGraphEntityThemeSelector,
  IRGraphRelationDefaults,
  IRGraphRelationDefaultsStyle,
  IRGraphRelationThemeSelector,
  IRGraphRule,
  IRGraphSurfaceDefaults,
} from '../../schemas';
import type { GraphAuthorLayer } from './types';

/** 按字段合并两个可选配置对象，跳过 `undefined` 并在结果为空时返回 `undefined` */
const mergeFields = <T extends object>(current: T | undefined, override: T | undefined): T | undefined => {
  const merged = mergeProperties<Partial<T>>([current, override], { shouldOverride: value => value !== undefined });
  return Object.keys(merged).length === 0 ? undefined : (merged as T);
};

/** 过滤实体样式中的 `undefined` 字段，并保留非空 `font` 对象的整体覆盖粒度 */
const definedEntityStyle = (style: IRGraphEntityDefaultsStyle | undefined): IRGraphEntityDefaultsStyle | undefined => {
  if (style === undefined) return undefined;

  const { font, ...fields } = mergeProperties([style], { shouldOverride: value => value !== undefined });
  const definedFont = mergeFields(undefined, font);

  return { ...fields, ...(definedFont === undefined ? {} : { font: definedFont }) };
};

/** 合并实体的默认样式与布局分组 */
const mergeEntityDefaults = (
  current: IRGraphEntityDefaults | undefined,
  override: IRGraphEntityDefaults | undefined,
): IRGraphEntityDefaults | undefined => {
  if (current === undefined && override === undefined) return undefined;

  const style = mergeGraphicStyle(definedEntityStyle(current?.style), definedEntityStyle(override?.style));
  const layout = mergeFields<IRGraphEntityDefaultsLayout>(current?.layout, override?.layout);

  return {
    ...(Object.keys(style).length === 0 ? {} : { style }),
    ...(layout === undefined ? {} : { layout }),
  };
};

/** 合并关系的路径样式、端标外观与标签默认配置 */
const mergeRelationDefaults = (
  current: IRGraphRelationDefaults | undefined,
  override: IRGraphRelationDefaults | undefined,
): IRGraphRelationDefaults | undefined => {
  if (current === undefined && override === undefined) return undefined;

  const style = mergeGraphicStyle<IRGraphRelationDefaultsStyle>(current?.style, override?.style);
  const sourceMarker = mergeFields(current?.sourceMarker, override?.sourceMarker);
  const targetMarker = mergeFields(current?.targetMarker, override?.targetMarker);
  const labelFont = mergeFields(current?.labelFont, override?.labelFont);
  const labelTextForeground = override?.labelTextForeground ?? current?.labelTextForeground;
  const labelOpacity = override?.labelOpacity ?? current?.labelOpacity;

  return {
    ...(labelTextForeground === undefined ? {} : { labelTextForeground }),
    ...(labelOpacity === undefined ? {} : { labelOpacity }),
    ...(Object.keys(style).length === 0 ? {} : { style }),
    ...(sourceMarker === undefined ? {} : { sourceMarker }),
    ...(targetMarker === undefined ? {} : { targetMarker }),
    ...(labelFont === undefined ? {} : { labelFont }),
  };
};

/**
 * 合并两层 Group 或 Block 外框默认外观，跳过 `override` 中为 `undefined` 的字段
 *
 * @param current 当前外框默认外观
 * @param override 高优先级覆盖外观
 * @returns 合并后的外框外观；两者均为 `undefined` 时返回 `undefined`
 */
export const mergeGraphSurfaceDefaults = (
  current: IRGraphSurfaceDefaults | undefined,
  override: IRGraphSurfaceDefaults | undefined,
): IRGraphSurfaceDefaults | undefined => {
  if (current === undefined && override === undefined) return undefined;
  return mergeProperties([current, override], { shouldOverride: value => value !== undefined });
};

/**
 * 按目标类别合并两层 Graph 局部默认配置，保持各子字段原有的覆盖粒度
 *
 * @param current 基础默认配置
 * @param override 高优先级覆盖配置
 * @returns 合并后的 Graph 默认配置；两者均为 `undefined` 时返回 `undefined`
 */
export const mergeGraphDefaults = (
  current: IRGraphDefaults | undefined,
  override: IRGraphDefaults | undefined,
): IRGraphDefaults | undefined => {
  if (current === undefined && override === undefined) return undefined;

  const entity = mergeEntityDefaults(current?.entity, override?.entity);
  const relation = mergeRelationDefaults(current?.relation, override?.relation);
  const group = mergeGraphSurfaceDefaults(current?.group, override?.group);
  const block = mergeGraphSurfaceDefaults(current?.block, override?.block);

  return {
    ...mergeProperties([current, override], { shouldOverride: value => value !== undefined }),
    ...(entity === undefined ? {} : { entity }),
    ...(relation === undefined ? {} : { relation }),
    ...(group === undefined ? {} : { group }),
    ...(block === undefined ? {} : { block }),
  };
};

/**
 * 按由外向内的作用域顺序汇总祖先配置层对 Group 或 Block 外框的默认外观
 *
 * @param layers 按继承顺序排列的祖先配置层
 * @param target 外框目标类型（`group` 或 `block`）
 * @returns 合并后的外框默认外观；所有层均未配置时返回 `undefined`
 */
export const resolveGraphAuthorSurfaceDefaults = (
  layers: ReadonlyArray<GraphAuthorLayer>,
  target: 'group' | 'block',
): IRGraphSurfaceDefaults | undefined =>
  layers.reduce<IRGraphSurfaceDefaults | undefined>(
    (current, layer) => mergeGraphSurfaceDefaults(current, layer.defaults?.[target]),
    undefined,
  );

const mergeRules = (defaults: ReadonlyArray<IRGraphRule>, overrides: ReadonlyArray<IRGraphRule> | undefined) => [
  ...defaults,
  ...(overrides ?? []),
];

const jsonEqual = (left: JsonValue, right: JsonValue): boolean => {
  if (Array.isArray(left) || Array.isArray(right)) {
    return (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((value, index) => jsonEqual(value, right[index]))
    );
  }

  if (typeof left === 'object' && left !== null && typeof right === 'object' && right !== null) {
    const leftObject = left as JsonObject;
    const rightObject = right as JsonObject;
    const keys = Object.keys(leftObject);

    return (
      keys.length === Object.keys(rightObject).length && keys.every(key => jsonEqual(leftObject[key], rightObject[key]))
    );
  }

  return left === right;
};

const isJsonObject = (value: JsonValue): value is JsonObject =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * 递归判断选择器中的谓词参数是否为目标规范参数的子集
 *
 * @param selector 选择器中声明的期望参数对象
 * @param params 成员经 Schema 解析后的实际谓词参数对象
 * @returns 所有期望键值均匹配时返回 `true`，否则返回 `false`
 */
export const doGraphPredicateParamsMatchSelector = (selector: JsonObject, params: JsonObject): boolean =>
  Object.entries(selector).every(([key, expected]) => {
    if (!Object.hasOwn(params, key)) return false;

    const actual = params[key];
    if (isJsonObject(expected) && isJsonObject(actual)) {
      return doGraphPredicateParamsMatchSelector(expected, actual);
    }

    return jsonEqual(expected, actual);
  });

const selectorIncludes = (selector: string | ReadonlyArray<string> | undefined, value: string | undefined): boolean =>
  selector === undefined ||
  (value !== undefined && (typeof selector === 'string' ? selector === value : selector.includes(value)));

/** 供主题与规则选择器匹配的规范成员语义摘要 */
export type CanonicalSelectorSubject = Readonly<{
  /** 成员的角色标识 */
  role: string;
  /** 可选的子类型标识 */
  kind?: string;
  /** 可选的已解析谓词名称及规范参数 */
  predicate?: Readonly<{
    /** 已注册的谓词名称 */
    name: string;
    /** 经 Schema 校验后的谓词参数 */
    params: JsonObject;
  }>;
  /** 可选的语义状态 */
  status?: string;
  /** 可选的有效关系方向（仅关系成员提供） */
  direction?: string;
}>;

/**
 * 判断成员的完整语义摘要是否命中指定的主题或规则选择器
 *
 * @param selector 待匹配的选择器；为 `undefined` 时匹配所有成员
 * @param subject 成员的规范语义摘要
 * @returns 命中时返回 `true`，否则返回 `false`
 */
export const doesGraphSubjectMatchThemeSelector = (
  selector: IRGraphEntityThemeSelector | IRGraphRelationThemeSelector | undefined,
  subject: CanonicalSelectorSubject,
): boolean => {
  if (selector === undefined) return true;
  if (!selectorIncludes(selector.role, subject.role)) return false;
  if (!selectorIncludes(selector.kind, subject.kind)) return false;
  if (!selectorIncludes(selector.status, subject.status)) return false;
  if ('direction' in selector && !selectorIncludes(selector.direction, subject.direction)) return false;
  if (selector.predicate === undefined) return true;
  if (subject.predicate === undefined || !selectorIncludes(selector.predicate.name, subject.predicate.name))
    return false;

  return (
    selector.predicate.params === undefined ||
    doGraphPredicateParamsMatchSelector(selector.predicate.params, subject.predicate.params)
  );
};

/** 校验主题或规则选择器引用键所需的成员注册表上下文 */
export type GraphThemeSelectorRegistryContext = Readonly<{
  /** 选择器对应的成员类别 */
  member: 'Entity' | 'Relation';
  /** 当前可用的角色注册表 */
  roles: ReadonlyMap<string, unknown>;
  /** 当前可用的子类型键集合或注册表 */
  kinds: ReadonlySet<string> | ReadonlyMap<string, unknown>;
  /** 当前可用的谓词注册表 */
  predicates: ReadonlyMap<string, unknown>;
}>;

const selectorKeys = (value: string | ReadonlyArray<string> | undefined): ReadonlyArray<string> =>
  value === undefined ? [] : typeof value === 'string' ? [value] : value;

/**
 * 校验选择器中引用的角色、子类型与谓词键均已在对应成员注册表中注册
 *
 * @param selector 待校验的选择器；为 `undefined` 时直接通过
 * @param context 包含目标成员可用注册表的校验上下文
 * @throws {RetikzGraphError} 任一引用键未注册时抛出 `GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED`
 */
export const assertGraphThemeSelector = (
  selector: IRGraphEntityThemeSelector | IRGraphRelationThemeSelector | undefined,
  context: GraphThemeSelectorRegistryContext,
): void => {
  const assertSelectorKeysRegistered = (
    keys: ReadonlyArray<string>,
    registry: ReadonlySet<string> | ReadonlyMap<string, unknown>,
    capability: string,
  ): void => {
    for (const key of keys) {
      if (!registry.has(key)) {
        throw new RetikzGraphError({
          code: RetikzGraphErrorCode.ProviderDefinitionNotRegistered,
          message: `${capability} selector key '${key}' is not registered.`,
          details: { capability, key, availableKeys: [...registry.keys()] },
        });
      }
    }
  };

  if (selector === undefined) return;

  const capabilityPrefix = context.member.toLowerCase();
  assertSelectorKeysRegistered(selectorKeys(selector.role), context.roles, `${capabilityPrefix}-role`);
  assertSelectorKeysRegistered(selectorKeys(selector.kind), context.kinds, `${capabilityPrefix}-kind`);
  assertSelectorKeysRegistered(
    selectorKeys(selector.predicate?.name),
    context.predicates,
    `${capabilityPrefix}-predicate`,
  );
};

/**
 * 根据当前 Core Theme 与已注册的 Graph 主题定义，合并生成完整的默认配置与有序规则
 *
 * @param theme 当前生效的 Core Theme；当 `theme.name` 为 `undefined` 时直接返回内置 Neutral 基线
 * @param styles 按名称索引的 Graph 主题定义注册表
 * @returns 合并基线与命名主题覆盖后的默认配置与规则集合
 * @throws {RetikzGraphError} `theme.name` 未注册时抛出 `GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED`；主题 `resolve` 回调失败时抛出 `GRAPH_PROVIDER_DEFINITION_CALLBACK_FAILED`
 */
export const resolveGraphTheme = (
  theme: CanonicalTheme,
  styles: ReadonlyMap<string, GraphThemeDefinition>,
): GraphThemeResolution => {
  const baseline = getDefaultGraphThemePreset(theme);
  if (theme.name === undefined) return baseline;

  const definition = styles.get(theme.name);
  if (definition === undefined) {
    throw new RetikzGraphError({
      code: RetikzGraphErrorCode.ProviderDefinitionNotRegistered,
      message: `Graph theme '${theme.name}' is not registered.`,
      details: { capability: 'graph-theme', key: theme.name, availableKeys: [...styles.keys()] },
    });
  }

  try {
    const source = structuredClone(definition.resolve(theme));

    return {
      defaults: mergeGraphDefaults(baseline.defaults, source.defaults) ?? baseline.defaults,
      rules: mergeRules(baseline.rules, source.rules),
    };
  } catch (cause) {
    throw new RetikzGraphError({
      code: RetikzGraphErrorCode.ProviderDefinitionCallbackFailed,
      message: `Graph theme '${theme.name}' resolution failed.`,
      details: { capability: 'graph-theme', key: theme.name },
      cause,
    });
  }
};
