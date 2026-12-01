import { createRegressionChartProviderContribution } from '@retikz/chart/point';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedContext } from '@retikz/vanilla';

import { buildChartRecipeInput, buildChartRuntime, typedChartPartsOf } from '../../authoring';
import { lowerChartInput } from '../../shared';
import { normalizeRegressionChart } from './normalize';
import type { InputRegressionChartEmbed } from './types';

/** 在场景处理时规范化 RegressionChart 输入并复用统一数据准备 */
const buildRegressionChartRuntime = (input: InputRegressionChartEmbed) => {
  const parts = typedChartPartsOf(input);
  const source = normalizeRegressionChart({ ...parts.root, ...buildChartRecipeInput(input) });

  return buildChartRuntime(
    source,
    parts,
    createRegressionChartProviderContribution(parts.chartThemeDefinitions, parts.lowerOptions),
  );
};

/** 绑定当前配方的同步转换 */
export const regressionChartInputEmbedAdapter = {
  kind: 'chart.regression',
  lower: (input: InputRegressionChartEmbed, _context: InputEmbedContext) =>
    lowerChartInput(buildRegressionChartRuntime(input)),
};

/**
 * 创建可直接组合到 Vanilla Scene 的 Regression 节点
 */
export const regressionChart = (input: InputRegressionChartEmbed): InputEmbed<InputRegressionChartEmbed> =>
  embed({
    adapter: regressionChartInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
