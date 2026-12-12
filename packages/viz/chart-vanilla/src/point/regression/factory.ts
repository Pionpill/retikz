import { createRegressionChartProviderContribution } from '@retikz/chart/point';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedContext } from '@retikz/vanilla';

import { buildChartRecipeInput, buildChartRuntime, typedChartPartsOf } from '../../_authoring';
import { lowerChartInput } from '../../_shared';
import { normalizeRegressionChart } from './normalize';
import type { RegressionChartOptions } from './types';

/** 在场景处理时规范化 RegressionChart 输入并复用统一数据准备 */
const buildRegressionChartRuntime = (input: RegressionChartOptions) => {
  const parts = typedChartPartsOf(input);
  const source = normalizeRegressionChart({ ...parts.root, ...buildChartRecipeInput(input) });

  return buildChartRuntime(
    source,
    parts,
    createRegressionChartProviderContribution(parts.chartThemeDefinitions, parts.lowerOptions),
  );
};

/** 回归图的同步 `InputEmbed` 适配器 */
export const regressionChartInputEmbedAdapter = {
  kind: 'chart.regression',
  lower: (input: RegressionChartOptions, _context: InputEmbedContext) =>
    lowerChartInput(buildRegressionChartRuntime(input)),
};

/**
 * 创建可直接嵌入 Vanilla Scene 的回归图节点
 * @param options 回归图数据、字段映射、拟合配置、展示区域与样式配置
 * @returns 绑定回归图适配器的 `InputEmbed` 节点
 */
export const regressionChart = (options: RegressionChartOptions): InputEmbed<RegressionChartOptions> =>
  embed({
    adapter: regressionChartInputEmbedAdapter,
    ...(options.id === undefined ? {} : { id: options.id }),
    props: options,
  });
