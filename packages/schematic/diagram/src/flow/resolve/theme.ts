import type { CanonicalTheme } from '@retikz/core';
import { mergeProperties } from '@retikz/foundation';
import { mergeGraphDefaults } from '@retikz/graph';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../errors';
import type { FlowThemeDefinition } from '../contract';
import type {
  IRFlowDefaults,
  IRFlowDefaultsGroup,
  IRFlowDefaultsGroupCaptionText,
  IRFlowLayoutIntent,
} from '../schemas';

const mergeFields = <T extends object>(base: T | undefined, override: T | undefined): T | undefined => {
  const merged = mergeProperties<Partial<T>>([base, override], { shouldOverride: value => value !== undefined });
  return Object.keys(merged).length === 0 ? undefined : (merged as T);
};

/**
 * 合并两层稀疏 Flow 布局意图，高优先级覆盖中非 `undefined` 的字段替换基础值
 *
 * @param base 基础布局意图
 * @param override 高优先级覆盖意图
 * @returns 合并后的布局意图对象
 */
export const mergeFlowLayoutIntent = (
  base: IRFlowLayoutIntent | undefined,
  override: IRFlowLayoutIntent | undefined,
): IRFlowLayoutIntent => mergeFields(base, override) ?? {};

/** 合并实体与关系默认片段，复用 Graph 字段级覆盖粒度 */
const mergeGraphFlowDefaults = (
  base: IRFlowDefaults | undefined,
  override: IRFlowDefaults | undefined,
): Pick<IRFlowDefaults, 'entity' | 'relation'> => {
  const merged = mergeGraphDefaults(
    base === undefined ? undefined : { entity: base.entity, relation: base.relation },
    override === undefined ? undefined : { entity: override.entity, relation: override.relation },
  );
  return {
    ...(merged?.entity === undefined ? {} : { entity: merged.entity }),
    ...(merged?.relation === undefined && base?.relation === undefined && override?.relation === undefined
      ? {}
      : {
          relation: {
            ...merged?.relation,
            source: mergeFields(base?.relation?.source, override?.relation?.source),
            target: mergeFields(base?.relation?.target, override?.relation?.target),
          },
        }),
  };
};

/** 合并分组标题区单条文本的样式与排版默认值；字体配置在每层整体替换 */
const mergeGroupCaptionText = (
  base: IRFlowDefaultsGroupCaptionText | undefined,
  override: IRFlowDefaultsGroupCaptionText | undefined,
): IRFlowDefaultsGroupCaptionText | undefined => {
  const merged = mergeFields(base, override);
  if (merged === undefined) return undefined;

  const { font: _font, ...fields } = merged;
  void _font;
  const definedOverride = mergeProperties([override?.font], { shouldOverride: value => value !== undefined });
  const candidateFont =
    Object.keys(definedOverride).length === 0
      ? mergeProperties([base?.font], { shouldOverride: value => value !== undefined })
      : definedOverride;
  const font = Object.keys(candidateFont).length === 0 ? undefined : candidateFont;
  const result = { ...fields, ...(font === undefined ? {} : { font }) };

  return Object.keys(result).length === 0 ? undefined : result;
};

const mergeGroupDefaults = (
  base: IRFlowDefaultsGroup | undefined,
  override: IRFlowDefaultsGroup | undefined,
): IRFlowDefaultsGroup | undefined => {
  if (base === undefined && override === undefined) return undefined;

  const { caption: baseCaption, ...baseSurface } = base ?? {};
  const { caption: overrideCaption, ...overrideSurface } = override ?? {};
  const surface = mergeFields(baseSurface, overrideSurface);
  const { title: baseTitle, description: baseDescription, ...baseArrangement } = baseCaption ?? {};
  const { title: overrideTitle, description: overrideDescription, ...overrideArrangement } = overrideCaption ?? {};
  const title = mergeGroupCaptionText(baseTitle, overrideTitle);
  const description = mergeGroupCaptionText(baseDescription, overrideDescription);
  const caption =
    baseCaption === undefined && overrideCaption === undefined
      ? undefined
      : {
          ...mergeFields(baseArrangement, overrideArrangement),
          ...(title === undefined ? {} : { title }),
          ...(description === undefined ? {} : { description }),
        };

  return {
    ...(surface === undefined ? {} : surface),
    ...(caption === undefined ? {} : { caption }),
  };
};

/**
 * 按布局间距、实体、分组与关系四类目标合并两层 Flow 稀疏默认配置
 *
 * @param base 基础默认配置
 * @param override 高优先级覆盖配置
 * @returns 合并后的 Flow 默认配置
 */
export const mergeFlowDefaults = (
  base: IRFlowDefaults | undefined,
  override: IRFlowDefaults | undefined,
): IRFlowDefaults => {
  const graph = mergeGraphFlowDefaults(base, override);
  const layout = mergeFields(base?.layout, override?.layout);
  const group = mergeGroupDefaults(base?.group, override?.group);

  return {
    ...(layout === undefined ? {} : { layout }),
    ...(graph.entity === undefined ? {} : { entity: graph.entity }),
    ...(group === undefined ? {} : { group }),
    ...(graph.relation === undefined ? {} : { relation: graph.relation }),
  };
};

const resolveRegisteredDefaults = (
  theme: CanonicalTheme,
  registry: ReadonlyMap<string, FlowThemeDefinition>,
): IRFlowDefaults | undefined => {
  if (theme.name === undefined) return undefined;

  const definition = registry.get(theme.name);
  if (definition === undefined) {
    throw new RetikzDiagramError({
      code: RetikzDiagramErrorCode.ProviderDefinitionNotRegistered,
      message: `Flow theme '${theme.name}' is not registered.`,
      details: { capability: 'flow-theme', key: theme.name, availableKeys: [...registry.keys()] },
    });
  }

  try {
    return structuredClone(definition.resolve(theme));
  } catch (cause) {
    throw new RetikzDiagramError({
      code: RetikzDiagramErrorCode.ProviderDefinitionCallbackFailed,
      message: `Flow theme '${theme.name}' resolution failed.`,
      details: { capability: 'flow-theme', key: theme.name },
      cause,
    });
  }
};

/**
 * 合并当前 Core Theme 对应的命名 Flow 主题定义与实例内联 `defaultFlow`，解析最终 Flow 默认配置
 *
 * @param theme 当前生效的完整 Core Theme
 * @param styles 按名称索引的 Flow 主题定义注册表
 * @param inline 可选的实例级 `defaultFlow` 覆盖
 * @returns 合并后的 Flow 默认配置
 * @throws {RetikzDiagramError} 命名主题未注册时抛出 `DIAGRAM_PROVIDER_DEFINITION_NOT_REGISTERED`；主题回调失败时抛出 `DIAGRAM_PROVIDER_DEFINITION_CALLBACK_FAILED`
 */
export const resolveFlowTheme = (
  theme: CanonicalTheme,
  styles: ReadonlyMap<string, FlowThemeDefinition>,
  inline?: IRFlowDefaults,
): IRFlowDefaults => {
  const registered = resolveRegisteredDefaults(theme, styles);
  const source = inline;
  return mergeFlowDefaults(registered, source);
};
