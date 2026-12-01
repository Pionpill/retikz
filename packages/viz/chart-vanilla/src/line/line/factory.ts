import { createLineChartProviderContribution } from '@retikz/chart/line';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedContext } from '@retikz/vanilla';

import { buildChartRecipeInput, buildChartRuntime, typedChartPartsOf } from '../../authoring';
import { lowerChartInput } from '../../shared';
import { normalizeLineChart } from './normalize';
import type { InputLineChartEmbed } from './types';

/** 在场景处理时规范化 LineChart 输入并复用统一数据准备 */
const buildLineChartRuntime = (input: InputLineChartEmbed) => {
  const parts = typedChartPartsOf(input);
  const source = normalizeLineChart({ ...parts.root, ...buildChartRecipeInput(input) });

  return buildChartRuntime(
    source,
    parts,
    createLineChartProviderContribution(parts.chartThemeDefinitions, parts.lowerOptions),
  );
};

/** 绑定当前配方的同步转换 */
export const lineChartInputEmbedAdapter = {
  kind: 'chart.line',
  lower: (input: InputLineChartEmbed, _context: InputEmbedContext) => lowerChartInput(buildLineChartRuntime(input)),
};

/**
 * 创建可直接组合到 Vanilla Scene 的 Line 节点
 */
export const lineChart = (input: InputLineChartEmbed): InputEmbed<InputLineChartEmbed> =>
  embed({
    adapter: lineChartInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
