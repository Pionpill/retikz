import type { IRChartSource } from '@retikz/chart';
import type { CoreProviderContribution } from '@retikz/core';
import { pathClipProvider } from '@retikz/extension';
import { createPlotProviderContribution } from '@retikz/plot';

import type { InputChartRuntime } from './types';

/**
 * 组合 Chart 配方 provider、Plot provider 与路径裁剪扩展，生成统一的 Core 依赖贡献
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 * @param input 包含数据集、lowering 选项与 Chart provider contribution 的运行时输入
 * @returns 合并后的 Core provider contribution
 */
export const buildChartProviderContribution = <TSource extends IRChartSource>(
  input: InputChartRuntime<TSource>,
): CoreProviderContribution => {
  const plot = createPlotProviderContribution(input.datasets, input.lowerOptions);
  return {
    roots: [...input.chartProviderContribution.roots, ...plot.roots],
    providers: [pathClipProvider, ...plot.providers, ...input.chartProviderContribution.providers],
  };
};
