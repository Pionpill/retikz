import { createSlopeChartProviderContribution } from '@retikz/chart/line';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedContext } from '@retikz/vanilla';

import { buildChartRecipeInput, buildChartRuntime, typedChartPartsOf } from '../../_authoring';
import { lowerChartInput } from '../../_shared';
import { normalizeSlopeChart } from './normalize';
import type { SlopeChartOptions } from './types';

/** 在场景处理时规范化 SlopeChart 输入并复用统一数据准备 */
const buildSlopeChartRuntime = (input: SlopeChartOptions) => {
  const parts = typedChartPartsOf(input);
  const source = normalizeSlopeChart({ ...parts.root, ...buildChartRecipeInput(input) });

  return buildChartRuntime(
    source,
    parts,
    createSlopeChartProviderContribution(parts.chartThemeDefinitions, parts.lowerOptions),
  );
};

/** 绑定当前配方的同步转换 */
export const slopeChartInputEmbedAdapter = {
  kind: 'chart.slope',
  lower: (input: SlopeChartOptions, _context: InputEmbedContext) => lowerChartInput(buildSlopeChartRuntime(input)),
};

/**
 * 创建可直接组合到 Vanilla Scene 的 Slope 节点
 */
export const slopeChart = (options: SlopeChartOptions): InputEmbed<SlopeChartOptions> =>
  embed({
    adapter: slopeChartInputEmbedAdapter,
    ...(options.id === undefined ? {} : { id: options.id }),
    props: options,
  });
