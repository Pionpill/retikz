import { createStripChartProviderContribution } from '@retikz/chart/point';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedContext } from '@retikz/vanilla';

import { buildChartRecipeInput, buildChartRuntime, typedChartPartsOf } from '../../_authoring';
import { lowerChartInput } from '../../_shared';
import { normalizeStripChart } from './normalize';
import type { StripChartOptions } from './types';

/** 在场景处理时规范化 StripChart 输入并复用统一数据准备 */
const buildStripChartRuntime = (input: StripChartOptions) => {
  const parts = typedChartPartsOf(input);
  const source = normalizeStripChart({ ...parts.root, ...buildChartRecipeInput(input) });

  return buildChartRuntime(
    source,
    parts,
    createStripChartProviderContribution(parts.chartThemeDefinitions, parts.lowerOptions),
  );
};

/** 条带图的同步 `InputEmbed` 适配器 */
export const stripChartInputEmbedAdapter = {
  kind: 'chart.strip',
  lower: (input: StripChartOptions, _context: InputEmbedContext) => lowerChartInput(buildStripChartRuntime(input)),
};

/**
 * 创建可直接嵌入 Vanilla Scene 的条带图节点
 * @param options 条带图数据、字段映射、抖动配置、展示区域与样式配置
 * @returns 绑定条带图适配器的 `InputEmbed` 节点
 */
export const stripChart = (options: StripChartOptions): InputEmbed<StripChartOptions> =>
  embed({
    adapter: stripChartInputEmbedAdapter,
    ...(options.id === undefined ? {} : { id: options.id }),
    props: options,
  });
