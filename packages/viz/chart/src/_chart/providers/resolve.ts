import { RetikzChartError, RetikzChartErrorCode } from '../../error';
import type { ChartResolution } from '../resolve';
import { resolveSelectedChart } from '../resolve';
import type { IRChartSource } from '../schemas';
import { chartThemeDefinitionsOf } from './theme';
import type { ChartProviderResolveContext } from './types';

/**
 * 校验 family 并从注册表中查找当前图表对应的配方定义
 * @param source 待解析的 Chart Source IR
 * @param registry 包含当前 family 与活跃配方映射的注册表
 * @returns 匹配的配方定义
 * @throws {RetikzChartError} 当 `source.recipe.chartType` 未注册或 `source.type` 与 `registry.family` 不匹配时抛出
 */
export const selectChartRecipe = (
  source: IRChartSource,
  registry: Pick<ChartProviderResolveContext['registry'], 'recipes' | 'family'>,
) => {
  const recipe = registry.recipes.get(source.recipe.chartType);
  if (recipe === undefined) {
    throw new RetikzChartError({
      code: RetikzChartErrorCode.ProviderDefinitionUnknown,
      message: `Chart recipe "${source.recipe.chartType}" is not active in this Chart provider`,
      details: { path: ['recipe', 'chartType'], chartType: source.recipe.chartType },
    });
  }

  if (source.type !== registry.family) {
    throw new RetikzChartError({
      code: RetikzChartErrorCode.ProviderFamilyMismatch,
      message: `Chart family "${source.type}" does not match provider family "${registry.family}"`,
      details: { path: ['type'], family: source.type, expected: registry.family },
    });
  }

  return recipe;
};

/**
 * 使用当前 provider 注册表中的配方与主题上下文解析完整图表
 * @param source 待解析的 Chart Source IR
 * @param context 包含 Core 主题与当前 provider 注册表的解析上下文
 * @returns 包含展示层 Surface、布局尺寸与告警的解析结果
 * @throws {RetikzChartError} 当配方查找、主题链解析或图表求值失败时抛出
 */
export const resolveChartFromProvider = (
  source: IRChartSource,
  context: ChartProviderResolveContext,
): ChartResolution => {
  const { registry } = context;
  const recipe = selectChartRecipe(source, registry);
  return resolveSelectedChart(source, {
    theme: context.theme,
    recipe,
    chartThemeDefinitions: chartThemeDefinitionsOf(context.theme, registry.themes),
    runtime: registry.runtime,
  });
};
