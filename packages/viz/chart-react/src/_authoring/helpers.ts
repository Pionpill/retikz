import type { PlotsLoweringOptions, PlotDefinitions } from '@retikz/plot';

type PlotAuthoringRuntime = Readonly<{
  resolveLabel?: NonNullable<PlotsLoweringOptions['resolveLabel']>;
}>;

/**
 * 将上下文中的 Plot 主题定义合并进图表自身的 `lowerOptions`，图表显式定义排在后方以覆盖外层主题
 * @param lowerOptions 图表自身传入的 Plot lowering 选项
 * @param ambientThemeDefinitions 从外层 Plot 主题上下文继承的主题定义列表
 * @returns 合并后的 `PlotsLoweringOptions`；若无外层主题定义则原样返回 `lowerOptions`
 */
export const mergeAmbientPlotThemeDefinitions = (
  lowerOptions: PlotsLoweringOptions | undefined,
  ambientThemeDefinitions: PlotDefinitions['plotThemeDefinitions'],
): PlotsLoweringOptions | undefined => {
  if (ambientThemeDefinitions === undefined || ambientThemeDefinitions.length === 0) return lowerOptions;

  const explicit = lowerOptions?.definitions?.plotThemeDefinitions;

  return {
    ...lowerOptions,
    definitions: {
      ...lowerOptions?.definitions,
      plotThemeDefinitions:
        explicit === undefined ? ambientThemeDefinitions : [...ambientThemeDefinitions, ...explicit],
    },
  };
};

/**
 * 将 `<ChartExtension>` 收集到的 Plot 运行期回调合并进 `lowerOptions`，显式 `lowerOptions` 优先
 * @param lowerOptions 图表自身传入的 Plot lowering 选项
 * @param runtime Plot 扩展声明收集出的运行期回调配置
 * @returns 合并后的 `PlotsLoweringOptions`；若无运行期回调则原样返回 `lowerOptions`
 */
export const mergePlotRuntimeLowerOptions = (
  lowerOptions: PlotsLoweringOptions | undefined,
  runtime: PlotAuthoringRuntime,
): PlotsLoweringOptions | undefined => {
  if (runtime.resolveLabel === undefined) return lowerOptions;

  return {
    ...(lowerOptions ?? {}),
    resolveLabel: { ...runtime.resolveLabel, ...(lowerOptions?.resolveLabel ?? {}) },
  };
};
