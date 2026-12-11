import { createRangedDotChartProviderContribution } from '@retikz/chart/point';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedContext } from '@retikz/vanilla';

import { buildChartRecipeInput, buildChartRuntime, typedChartPartsOf } from '../../_authoring';
import { lowerChartInput } from '../../_shared';
import { normalizeRangedDotChart } from './normalize';
import type { RangedDotChartOptions } from './types';

/** 在场景处理时规范化 RangedDotChart 输入并复用统一数据准备 */
const buildRangedDotChartRuntime = (input: RangedDotChartOptions) => {
  const parts = typedChartPartsOf(input);
  const source = normalizeRangedDotChart({ ...parts.root, ...buildChartRecipeInput(input) });

  return buildChartRuntime(
    source,
    parts,
    createRangedDotChartProviderContribution(parts.chartThemeDefinitions, parts.lowerOptions),
  );
};

/** 绑定当前配方的同步转换 */
export const rangedDotChartInputEmbedAdapter = {
  kind: 'chart.ranged-dot',
  lower: (input: RangedDotChartOptions, _context: InputEmbedContext) =>
    lowerChartInput(buildRangedDotChartRuntime(input)),
};

/**
 * 创建可直接组合到 Vanilla Scene 的 RangedDot 节点
 */
export const rangedDotChart = (options: RangedDotChartOptions): InputEmbed<RangedDotChartOptions> =>
  embed({
    adapter: rangedDotChartInputEmbedAdapter,
    ...(options.id === undefined ? {} : { id: options.id }),
    props: options,
  });
