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

/** 气泡图的同步 `InputEmbed` 适配器 */
export const bubbleChartInputEmbedAdapter = {
  kind: 'chart.bubble',
  lower: (input: BubbleChartOptions, _context: InputEmbedContext) => lowerChartInput(buildBubbleChartRuntime(input)),
};

/**
 * 创建可直接嵌入 Vanilla Scene 的气泡图节点
 * @param options 气泡图数据、字段映射、展示区域与样式配置
 * @returns 绑定气泡图适配器的 `InputEmbed` 节点
 */
export const bubbleChart = (options: BubbleChartOptions): InputEmbed<BubbleChartOptions> =>
  embed({
    adapter: bubbleChartInputEmbedAdapter,
    ...(options.id === undefined ? {} : { id: options.id }),
    props: options,
  });
