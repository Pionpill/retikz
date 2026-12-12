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

/** 连接散点图的同步 `InputEmbed` 适配器 */
export const connectedScatterChartInputEmbedAdapter = {
  kind: 'chart.connected-scatter',
  lower: (input: ConnectedScatterChartOptions, _context: InputEmbedContext) =>
    lowerChartInput(buildConnectedScatterChartRuntime(input)),
};

/**
 * 创建可直接嵌入 Vanilla Scene 的连接散点图节点
 * @param options 连接散点图数据、字段映射、展示区域与样式配置
 * @returns 绑定连接散点图适配器的 `InputEmbed` 节点
 */
export const connectedScatterChart = (
  options: ConnectedScatterChartOptions,
): InputEmbed<ConnectedScatterChartOptions> =>
  embed({
    adapter: connectedScatterChartInputEmbedAdapter,
    ...(options.id === undefined ? {} : { id: options.id }),
    props: options,
  });
