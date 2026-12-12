import type { PlotsLoweringOptions } from '@retikz/plot';

import type { ChartThemeDefinition } from '../../_chart/contract';
import type { ChartProviderContribution } from '../../_chart/providers';
import { createChartProviderContribution } from '../../_chart/providers';
import { ChartFamily } from '../constants';
import { bubbleChartDefinition } from './recipe';

/**
 * 创建注册气泡图配方的 Core provider contribution
 * @param chartThemeDefinitions 可选的命名 Chart 主题定义列表，默认为空数组
 * @param lowerOptions 可选的 Plot lowering 运行期选项，默认为空对象
 * @returns 可注入 Core 编译流程的气泡图 provider contribution
 */
export const createBubbleChartProviderContribution = (
  chartThemeDefinitions: ReadonlyArray<ChartThemeDefinition> = [],
  lowerOptions: PlotsLoweringOptions = {},
): ChartProviderContribution =>
  createChartProviderContribution({
    family: ChartFamily.Point,
    recipe: bubbleChartDefinition,
    chartThemeDefinitions,
    lowerOptions,
  });
