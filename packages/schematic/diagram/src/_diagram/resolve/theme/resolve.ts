import type { CanonicalTheme } from '@retikz/core';
import { resolveBoxSpacing } from '@retikz/core';
import { mergeProperties } from '@retikz/foundation';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import type { DiagramThemeDefinition } from '../../contract';
import { getDefaultDiagramTheme } from '../../providers';
import type { IRDiagramDefaults, IRDiagramDefaultsPresentationText, IRDiagramPresentationText } from '../../schemas';
import type { CanonicalDiagramTextAppearance, CanonicalDiagramTheme, CanonicalDiagramThemeFrame } from './types';

type DiagramDefaultsFrame = NonNullable<IRDiagramDefaults['frame']>;

type DiagramDefaultsTextStyle = NonNullable<IRDiagramDefaultsPresentationText['style']>;

type DiagramDefaultsTextLayout = NonNullable<IRDiagramDefaultsPresentationText['layout']>;

const mergeFields = <T extends object>(base: T | undefined, override: T | undefined): T | undefined => {
  const merged = mergeProperties<Partial<T>>([base, override], { shouldOverride: value => value !== undefined });
  return Object.keys(merged).length === 0 ? undefined : (merged as T);
};

/** 合并字体覆盖配置；非空 `override` 整体替换 `base`，空对象则沿用 `base` */
const mergeFont = <T extends object>(base: T | undefined, override: T | undefined): T | undefined => {
  const definedOverride = mergeProperties<Partial<T>>([override], { shouldOverride: value => value !== undefined });
  return Object.keys(definedOverride).length === 0 ? base : (definedOverride as T);
};

const mergeTextStyle = (
  base: DiagramDefaultsTextStyle | undefined,
  override: DiagramDefaultsTextStyle | undefined,
): DiagramDefaultsTextStyle | undefined => {
  const merged = mergeFields(base, override);
  if (merged === undefined) return undefined;

  const font = mergeFont(base?.font, override?.font);

  return { ...merged, ...(font === undefined ? {} : { font }) };
};

const mergeTextLayout = (
  base: DiagramDefaultsTextLayout | undefined,
  override: DiagramDefaultsTextLayout | undefined,
): DiagramDefaultsTextLayout | undefined => mergeFields(base, override);

const mergePresentationText = (
  base: IRDiagramDefaultsPresentationText | undefined,
  override: IRDiagramDefaultsPresentationText | undefined,
): IRDiagramDefaultsPresentationText | undefined => {
  if (base === undefined && override === undefined) return undefined;

  const style = mergeTextStyle(base?.style, override?.style);
  const layout = mergeTextLayout(base?.layout, override?.layout);

  return {
    ...(style === undefined ? {} : { style }),
    ...(layout === undefined ? {} : { layout }),
  };
};

/** 按外框与展示区结构合并两层 Diagram 默认配置 */
const mergeDiagramDefaults = (
  base: IRDiagramDefaults | undefined,
  override: IRDiagramDefaults | undefined,
): IRDiagramDefaults => {
  const frame = mergeFields(base?.frame, override?.frame);
  const title = mergePresentationText(base?.presentation?.title, override?.presentation?.title);
  const description = mergePresentationText(base?.presentation?.description, override?.presentation?.description);
  const presentation =
    title === undefined && description === undefined
      ? undefined
      : {
          ...(title === undefined ? {} : { title }),
          ...(description === undefined ? {} : { description }),
        };

  return {
    ...(frame === undefined ? {} : { frame }),
    ...(presentation === undefined ? {} : { presentation }),
  };
};

const resolveRegisteredDefaults = (
  theme: CanonicalTheme,
  registry: ReadonlyMap<string, DiagramThemeDefinition>,
): IRDiagramDefaults | undefined => {
  if (theme.name === undefined) return undefined;

  const definition = registry.get(theme.name);
  if (definition === undefined) {
    throw new RetikzDiagramError({
      code: RetikzDiagramErrorCode.ProviderDefinitionNotRegistered,
      message: `Diagram theme '${theme.name}' is not registered.`,
      details: { capability: 'diagram-theme', key: theme.name, availableKeys: [...registry.keys()] },
    });
  }

  try {
    return structuredClone(definition.resolve(theme));
  } catch (cause) {
    throw new RetikzDiagramError({
      code: RetikzDiagramErrorCode.ProviderDefinitionCallbackFailed,
      message: `Diagram theme '${theme.name}' resolution failed.`,
      details: { capability: 'diagram-theme', key: theme.name },
      cause,
    });
  }
};

const completeFrame = (frame: DiagramDefaultsFrame | undefined): CanonicalDiagramThemeFrame => ({
  padding: resolveBoxSpacing(frame?.padding ?? 16, 0),
  titleDescriptionGap: frame?.titleDescriptionGap ?? 6,
  headingMainGap: frame?.headingMainGap ?? 16,
  drawingLegendGap: frame?.drawingLegendGap ?? 16,
  cornerRadius: frame?.cornerRadius ?? 0,
  ...(frame?.background === undefined ? {} : { background: frame.background }),
  ...(frame?.border === undefined ? {} : { border: frame.border }),
});

const completeText = (slice: IRDiagramDefaultsPresentationText | undefined): CanonicalDiagramTextAppearance => ({
  textColor: slice?.style?.textColor ?? '#000000',
  opacity: slice?.style?.opacity ?? 1,
  font: slice?.style?.font ?? {},
  textAlign: slice?.layout?.textAlign ?? 'start',
  lineHeight: slice?.layout?.lineHeight ?? 20,
  ...(slice?.layout?.maxTextWidth === undefined ? {} : { maxTextWidth: slice.layout.maxTextWidth }),
});

/**
 * 按内置 Neutral 基线、已注册命名主题与实例内联默认配置的顺序解析完整 Diagram 主题
 *
 * @param theme 当前生效的完整 Core Theme
 * @param styles 按名称索引的 Diagram 主题定义注册表
 * @param inline 可选的实例级 `defaultDiagram` 覆盖
 * @returns 冻结的完整 Diagram 主题配置
 * @throws {RetikzDiagramError} 命名主题未注册时抛出 `DIAGRAM_PROVIDER_DEFINITION_NOT_REGISTERED`；主题回调失败时抛出 `DIAGRAM_PROVIDER_DEFINITION_CALLBACK_FAILED`
 */
export const resolveDiagramTheme = (
  theme: CanonicalTheme,
  styles: ReadonlyMap<string, DiagramThemeDefinition>,
  inline?: IRDiagramDefaults,
): CanonicalDiagramTheme => {
  const neutral = getDefaultDiagramTheme(theme);
  const registered = resolveRegisteredDefaults(theme, styles);
  const source = inline;
  const defaults = mergeDiagramDefaults(mergeDiagramDefaults(neutral, registered), source);

  return Object.freeze({
    frame: completeFrame(defaults.frame),
    presentation: {
      title: completeText(defaults.presentation?.title),
      description: completeText(defaults.presentation?.description),
    },
  });
};

const mergePresentationTextOverride = (
  base: CanonicalDiagramTextAppearance,
  override: IRDiagramPresentationText,
): CanonicalDiagramTextAppearance => {
  const style = override.style;
  const layout = override.layout;
  const font = mergeFont(base.font, style?.font);

  return {
    ...base,
    ...(style?.textColor === undefined ? {} : { textColor: style.textColor }),
    ...(style?.opacity === undefined ? {} : { opacity: style.opacity }),
    ...(font === undefined ? {} : { font }),
    ...(layout?.textAlign === undefined ? {} : { textAlign: layout.textAlign }),
    ...(layout?.lineHeight === undefined ? {} : { lineHeight: layout.lineHeight }),
    ...(layout?.maxTextWidth === undefined ? {} : { maxTextWidth: layout.maxTextWidth }),
  };
};

/**
 * 将单个标题或说明文本区的局部样式与排版覆盖合并到主题基线外观中
 *
 * @param text 实例级标题或说明文本区配置
 * @param appearance 主题解析得到的基线文字外观
 * @returns 最终用于渲染该文本区的文字外观
 */
export const resolveDiagramPresentationTextAppearance = (
  text: IRDiagramPresentationText,
  appearance: CanonicalDiagramTextAppearance,
): CanonicalDiagramTextAppearance => mergePresentationTextOverride(appearance, text);
