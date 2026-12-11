import type { IRPlot } from '@retikz/plot';

import { RetikzChartError, RetikzChartErrorCode } from '../../error';
import type { ChartThemeResolution } from '../contract';
import type { ChartSlotConsumption } from '../contract/recipe';
import type { ChartRecipeDefinition } from '../contract/recipe';
import type { IRChartSource } from '../schemas';
import { resolveChartMarks, resolveChartSemanticMarks } from './marks';
import { resolveChartPlot } from './plot';
import { resolveChartPresentation } from './presentation';
import { resolveChartTheme } from './theme';
import type { ChartResolution, SelectedChartResolveContext } from './types';

const assertConsumedSlots = (
  source: IRChartSource,
  recipe: Pick<ChartRecipeDefinition, 'chartType' | 'consumes'>,
  markConsumption: ChartSlotConsumption,
): void => {
  for (const owner of ['encodings', 'properties'] as const) {
    const consumers = new Set([...recipe.consumes[owner], ...markConsumption[owner]]);
    const values = owner === 'encodings' ? source.recipe.encodings : (source.recipe.properties ?? {});

    for (const slot of Object.keys(values)) {
      if (consumers.has(slot)) continue;

      throw new RetikzChartError({
        code: RetikzChartErrorCode.ResolveInputInvalid,
        message: `Chart ${owner} slot "${slot}" has no active consumer`,
        details: { path: ['recipe', owner, slot], slot, owner },
      });
    }
  }
};

/**
 * 解析数据准备与正式编译共用的完整 Plot IR 与非致命告警
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 * @param source 待解析的 Chart Source IR
 * @param context 包含已选配方与编码运行期注册表的解析上下文
 * @param defaultPlot 可选的来自主题继承链的 Plot 默认片段
 * @returns 生成的完整 `IRPlot` 与编译告警列表
 * @throws {RetikzChartError} 当配方解析、图元绑定、槽位消费检查或 Plot 校验失败时抛出
 */
export const resolveSelectedChartPlot = <TSource extends IRChartSource>(
  source: TSource,
  context: Pick<SelectedChartResolveContext<TSource>, 'recipe' | 'runtime'>,
  defaultPlot?: ChartThemeResolution['defaultPlot'],
): { plot: IRPlot; warnings: ChartResolution['warnings'] } => {
  const recipe = context.recipe;
  const runRecipe = <T>(stage: string, execute: () => T): T => {
    try {
      return execute();
    } catch (cause) {
      if (cause instanceof RetikzChartError) throw cause;
      throw new RetikzChartError({
        code: RetikzChartErrorCode.ResolvePlotInvalid,
        message: `Chart recipe '${recipe.chartType}' failed in ${stage}`,
        details: { chartType: recipe.chartType, stage },
        cause,
      });
    }
  };
  const encodingResolution = runRecipe('resolveEncodings', () =>
    recipe.resolveEncodings({
      source,
      encodings: source.recipe.encodings,
      runtime: context.runtime,
    }),
  );
  const recipeResolution = runRecipe('resolve', () =>
    recipe.resolve({
      ...(source.id === undefined ? {} : { id: source.id }),
      data: source.data,
      encodings: encodingResolution.encodings,
      properties: source.recipe.properties ?? {},
    }),
  );
  const markResolution = resolveChartMarks(source, recipe, encodingResolution.encodings);
  assertConsumedSlots(source, recipe, markResolution.consumption);
  const semanticMarkResolution = resolveChartSemanticMarks(recipeResolution, markResolution);
  const plot = resolveChartPlot(
    source,
    recipe,
    recipeResolution,
    encodingResolution,
    semanticMarkResolution.marks,
    context.runtime,
    defaultPlot,
  );
  return { plot, warnings: semanticMarkResolution.warnings };
};

/**
 * 解析图表主题与受其影响的完整 Plot IR
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 * @param source 待解析的 Chart Source IR
 * @param context 包含 Core 主题、配方定义、命名主题链与运行期注册表的上下文
 * @returns 包含主题解析结果、完整 `IRPlot` 与编译告警的对象
 * @throws {RetikzChartError} 当配方解析或 Plot 校验失败时抛出
 */
export const resolveChartContent = <TSource extends IRChartSource>(
  source: TSource,
  context: SelectedChartResolveContext<TSource>,
) => {
  const theme = resolveChartTheme(source, context);
  const { plot, warnings } = resolveSelectedChartPlot(source, context, theme.defaultPlot);
  return { theme, plot, warnings };
};

/**
 * 执行已选定配方的完整图表解析，输出展示层 Surface 与编译告警
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 * @param source 待解析的 Chart Source IR
 * @param context 包含 Core 主题、配方定义、命名主题链与运行期注册表的上下文
 * @returns 包含编译告警与展示层解析结果的 `ChartResolution`
 * @throws {RetikzChartError} 当配方解析或 Plot 校验失败时抛出
 */
export const resolveSelectedChart = <TSource extends IRChartSource>(
  source: TSource,
  context: SelectedChartResolveContext<TSource>,
): ChartResolution => {
  const { theme, plot, warnings } = resolveChartContent(source, context);
  return { warnings, presentation: resolveChartPresentation(source, plot, theme.defaults) };
};
