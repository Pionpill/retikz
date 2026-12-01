import { createRangedDotChartProviderContribution } from '@retikz/chart/point';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedContext } from '@retikz/vanilla';

import { buildChartRecipeInput, buildChartRuntime, typedChartPartsOf } from '../../authoring';
import { lowerChartInput } from '../../shared';
import { normalizeRangedDotChart } from './normalize';
import type { InputRangedDotChartEmbed } from './types';

/** 在场景处理时规范化 RangedDotChart 输入并复用统一数据准备 */
const buildRangedDotChartRuntime = (input: InputRangedDotChartEmbed) => {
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
  lower: (input: InputRangedDotChartEmbed, _context: InputEmbedContext) =>
    lowerChartInput(buildRangedDotChartRuntime(input)),
};

/**
 * 创建可直接组合到 Vanilla Scene 的 RangedDot 节点
 */
export const rangedDotChart = (input: InputRangedDotChartEmbed): InputEmbed<InputRangedDotChartEmbed> =>
  embed({
    adapter: rangedDotChartInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
