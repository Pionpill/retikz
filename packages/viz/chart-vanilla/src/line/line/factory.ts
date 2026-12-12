import { createLineChartProviderContribution } from '@retikz/chart/line';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedContext } from '@retikz/vanilla';

import { buildChartRecipeInput, buildChartRuntime, typedChartPartsOf } from '../../_authoring';
import { lowerChartInput } from '../../_shared';
import { normalizeLineChart } from './normalize';
import type { LineChartOptions } from './types';

/** 在场景处理时规范化 LineChart 输入并复用统一数据准备 */
const buildLineChartRuntime = (input: LineChartOptions) => {
  const parts = typedChartPartsOf(input);
  const source = normalizeLineChart({ ...parts.root, ...buildChartRecipeInput(input) });

  return buildChartRuntime(
    source,
    parts,
    createLineChartProviderContribution(parts.chartThemeDefinitions, parts.lowerOptions),
  );
};

/** 折线图的同步 `InputEmbed` 适配器 */
export const lineChartInputEmbedAdapter = {
  kind: 'chart.line',
  lower: (input: LineChartOptions, _context: InputEmbedContext) => lowerChartInput(buildLineChartRuntime(input)),
};

/**
 * 创建可直接嵌入 Vanilla Scene 的折线图节点
 * @param options 折线图数据、字段映射、展示区域与样式配置
 * @returns 绑定折线图适配器的 `InputEmbed` 节点
 */
export const lineChart = (options: LineChartOptions): InputEmbed<LineChartOptions> =>
  embed({
    adapter: lineChartInputEmbedAdapter,
    ...(options.id === undefined ? {} : { id: options.id }),
    props: options,
  });
