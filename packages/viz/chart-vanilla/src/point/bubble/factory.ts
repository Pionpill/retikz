import { createBubbleChartProviderContribution } from '@retikz/chart/point';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedContext } from '@retikz/vanilla';

import { buildChartRecipeInput, buildChartRuntime, typedChartPartsOf } from '../../_authoring';
import { lowerChartInput } from '../../_shared';
import { normalizeBubbleChart } from './normalize';
import type { BubbleChartOptions } from './types';

/** 在场景处理时规范化 BubbleChart 输入并复用统一数据准备 */
const buildBubbleChartRuntime = (input: BubbleChartOptions) => {
  const parts = typedChartPartsOf(input);
  const source = normalizeBubbleChart({ ...parts.root, ...buildChartRecipeInput(input) });

  return buildChartRuntime(
    source,
    parts,
    createBubbleChartProviderContribution(parts.chartThemeDefinitions, parts.lowerOptions),
  );
};

/** 绑定当前配方的同步转换 */
export const bubbleChartInputEmbedAdapter = {
  kind: 'chart.bubble',
  lower: (input: BubbleChartOptions, _context: InputEmbedContext) => lowerChartInput(buildBubbleChartRuntime(input)),
};

/**
 * 创建可直接组合到 Vanilla Scene 的 Bubble 节点
 */
export const bubbleChart = (options: BubbleChartOptions): InputEmbed<BubbleChartOptions> =>
  embed({
    adapter: bubbleChartInputEmbedAdapter,
    ...(options.id === undefined ? {} : { id: options.id }),
    props: options,
  });
