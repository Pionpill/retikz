import type { IRPlotAxisDefaults, IRPlotDefaults, IRPlotTypographyDefaults } from '../../schemas';

type JsonRecord = Record<string, unknown>;

const isPlainRecord = (value: unknown): value is JsonRecord =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const cloneValue = <T>(value: T): T => structuredClone(value);

const hasDefinedValue = (value: unknown, field?: string): boolean => {
  if (value === undefined) return false;
  if (value === null || typeof value !== 'object') return true;
  if (Array.isArray(value)) return value.length > 0;
  if (field === 'border') return true;

  return Object.entries(value).some(([key, child]) => hasDefinedValue(child, key));
};

const discriminatorOf = (value: JsonRecord): string | undefined => {
  const kind = value.kind;
  if (typeof kind === 'string') return kind;

  const type = value.type;

  return typeof type === 'string' ? type : undefined;
};

/**
 * 合并两个正式 Source 值
 * @description array、scalar、false、null、font、textOverflow 与不同 discriminator 整体替换；同 discriminator 的 object 逐字段合并。空对象和空 font 不产生覆盖
 */
const mergeSourceValue = (base: unknown, override: unknown, field: string | undefined = undefined): unknown => {
  if (override === undefined || !hasDefinedValue(override, field)) return cloneValue(base);
  if (field === 'font' || field === 'textOverflow') return cloneValue(override);
  if (!isPlainRecord(base) || !isPlainRecord(override)) return cloneValue(override);

  const baseDiscriminator = discriminatorOf(base);
  const overrideDiscriminator = discriminatorOf(override);
  if (
    baseDiscriminator !== undefined &&
    overrideDiscriminator !== undefined &&
    baseDiscriminator !== overrideDiscriminator
  ) {
    return cloneValue(override);
  }

  const merged: JsonRecord = cloneValue(base);

  for (const [key, value] of Object.entries(override)) {
    if (value === undefined) continue;
    const next = mergeSourceValue(merged[key], value, key);
    if (next !== undefined) merged[key] = next;
  }

  return merged;
};

/** 判断 defaults 片段是否包含至少一个有意义的 Source 值 */
const hasPlotDefaultsValue = (defaults: IRPlotDefaults | undefined): boolean =>
  defaults !== undefined && hasDefinedValue(defaults);

/**
 * 按字段粒度合并两份 Plot 视觉默认配置
 * @description 数组、标量、`false`、`null`、`font`、`textOverflow` 以及不同判别值的对象整体替换；其余对象逐字段深合并，空对象与空 `font` 不覆盖基线
 * @param base 基础 Plot 默认配置
 * @param override 稀疏覆盖配置
 * @returns 合并后的新 Plot 默认配置对象
 */
export const mergePlotDefaults = (
  base: IRPlotDefaults | undefined,
  override: IRPlotDefaults | undefined,
): IRPlotDefaults => mergeSourceValue(base ?? {}, override) ?? {};

/**
 * 合并一个 guide 文本样式；非空 font 与 textOverflow 作为原子字段整体替换
 * @template T 合并后保留的参考线文本样式结构类型
 */
export const mergeGuideTextStyle = <T extends object>(base: T | undefined, override: object | undefined): T =>
  (mergeSourceValue(base ?? {}, override) ?? {}) as T;

const typographyAppliedToAxis = (
  axis: IRPlotAxisDefaults | undefined,
  typography: IRPlotTypographyDefaults,
): IRPlotAxisDefaults | undefined => {
  if (axis === undefined) return undefined;

  const result: IRPlotAxisDefaults = { ...axis };
  if (axis.tickLabels !== undefined && axis.tickLabels !== false) {
    result.tickLabels = mergeGuideTextStyle(axis.tickLabels, typography);
  }

  if (axis.title !== undefined && axis.title !== false) {
    result.title = mergeGuideTextStyle(axis.title, typography);
  }

  return result;
};

const typographyAppliedToLegend = (
  legend: IRPlotDefaults['legend'],
  typography: IRPlotTypographyDefaults,
): IRPlotDefaults['legend'] | undefined => {
  if (legend === undefined) return undefined;

  return {
    ...legend,
    ...(legend.title === undefined ? {} : { title: mergeGuideTextStyle(legend.title, typography) }),
    ...(legend.label === undefined ? {} : { label: mergeGuideTextStyle(legend.label, typography) }),
  };
};

/**
 * 以单个来源的内部顺序应用 Plot defaults
 * @description 先让 typography 覆盖之前来源的 Axis/Legend 文字样式，再应用本来源专用字段，确保后来源的全局字体可覆盖早来源的专用字体
 */
export const applyPlotDefaults = (
  base: IRPlotDefaults | undefined,
  source: IRPlotDefaults | undefined,
): IRPlotDefaults => {
  if (!hasPlotDefaultsValue(source)) return cloneValue(base ?? {});

  const typography = source?.typography;
  if (typography === undefined || !hasDefinedValue(typography)) return mergePlotDefaults(base, source);

  const current = cloneValue(base ?? {});
  const typographyDefaults = mergeGuideTextStyle(current.typography, typography);
  const axis = typographyAppliedToAxis(current.axis, typography);
  const legend = typographyAppliedToLegend(current.legend, typography);
  const specializedSource: IRPlotDefaults = {
    ...(source?.plotArea === undefined ? {} : { plotArea: source.plotArea }),
    ...(source?.axis === undefined ? {} : { axis: source.axis }),
    ...(source?.legend === undefined ? {} : { legend: source.legend }),
    ...(source?.palette === undefined ? {} : { palette: source.palette }),
  };

  return mergePlotDefaults(
    {
      ...current,
      typography: typographyDefaults,
      ...(axis === undefined ? {} : { axis }),
      ...(legend === undefined ? {} : { legend }),
    },
    specializedSource,
  );
};
