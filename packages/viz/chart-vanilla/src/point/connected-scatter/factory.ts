import { createConnectedScatterChartProviderContribution } from '@retikz/chart/point';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedContext } from '@retikz/vanilla';

import { buildChartRecipeInput, buildChartRuntime, typedChartPartsOf } from '../../authoring';
import { lowerChartInput } from '../../shared';
import { normalizeConnectedScatterChart } from './normalize';
import type { InputConnectedScatterChartEmbed } from './types';

/** 在场景处理时规范化 ConnectedScatterChart 输入并复用统一数据准备 */
const buildConnectedScatterChartRuntime = (input: InputConnectedScatterChartEmbed) => {
  const parts = typedChartPartsOf(input);
  const source = normalizeConnectedScatterChart({ ...parts.root, ...buildChartRecipeInput(input) });

  return buildChartRuntime(
    source,
    parts,
    createConnectedScatterChartProviderContribution(parts.chartThemeDefinitions, parts.lowerOptions),
  );
};

/** 绑定当前配方的同步转换 */
export const connectedScatterChartInputEmbedAdapter = {
  kind: 'chart.connected-scatter',
  lower: (input: InputConnectedScatterChartEmbed, _context: InputEmbedContext) =>
    lowerChartInput(buildConnectedScatterChartRuntime(input)),
};

/**
 * 创建可直接组合到 Vanilla Scene 的 ConnectedScatter 节点
 */
export const connectedScatterChart = (
  input: InputConnectedScatterChartEmbed,
): InputEmbed<InputConnectedScatterChartEmbed> =>
  embed({
    adapter: connectedScatterChartInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
