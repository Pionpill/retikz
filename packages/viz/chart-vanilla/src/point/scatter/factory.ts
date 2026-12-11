import { createScatterChartProviderContribution } from '@retikz/chart/point';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedContext } from '@retikz/vanilla';

import { buildChartRecipeInput, buildChartRuntime, typedChartPartsOf } from '../../_authoring';
import { lowerChartInput } from '../../_shared';
import { normalizeScatterChart } from './normalize';
import type { ScatterChartOptions } from './types';

/** 在场景处理时规范化 ScatterChart 输入并复用统一数据准备 */
const buildScatterChartRuntime = (input: ScatterChartOptions) => {
  const parts = typedChartPartsOf(input);
  const source = normalizeScatterChart({ ...parts.root, ...buildChartRecipeInput(input) });

  return buildChartRuntime(
    source,
    parts,
    createScatterChartProviderContribution(parts.chartThemeDefinitions, parts.lowerOptions),
  );
};

/** 绑定当前配方的同步转换 */
export const scatterChartInputEmbedAdapter = {
  kind: 'chart.scatter',
  lower: (input: ScatterChartOptions, _context: InputEmbedContext) => lowerChartInput(buildScatterChartRuntime(input)),
};

/**
 * 创建可直接组合到 Vanilla Scene 的 Scatter 节点
 */
export const scatterChart = (options: ScatterChartOptions): InputEmbed<ScatterChartOptions> =>
  embed({
    adapter: scatterChartInputEmbedAdapter,
    ...(options.id === undefined ? {} : { id: options.id }),
    props: options,
  });
