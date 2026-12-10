import { createConnectedScatterChartProviderContribution } from '@retikz/chart/point';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedContext } from '@retikz/vanilla';

import { buildChartRecipeInput, buildChartRuntime, typedChartPartsOf } from '../../_authoring';
import { lowerChartInput } from '../../_shared';
import { normalizeConnectedScatterChart } from './normalize';
import type { ConnectedScatterChartOptions } from './types';

/** 在场景处理时规范化 ConnectedScatterChart 输入并复用统一数据准备 */
const buildConnectedScatterChartRuntime = (input: ConnectedScatterChartOptions) => {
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
  lower: (input: ConnectedScatterChartOptions, _context: InputEmbedContext) =>
    lowerChartInput(buildConnectedScatterChartRuntime(input)),
};

/**
 * 创建可直接组合到 Vanilla Scene 的 ConnectedScatter 节点
 */
export const connectedScatterChart = (
  options: ConnectedScatterChartOptions,
): InputEmbed<ConnectedScatterChartOptions> =>
  embed({
    adapter: connectedScatterChartInputEmbedAdapter,
    ...(options.id === undefined ? {} : { id: options.id }),
    props: options,
  });
