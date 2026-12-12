import type { InputEmbedContribution } from '@retikz/vanilla';

import { buildChartProviderContribution } from './contribution';
import { wrapChartPanel } from './scope';
import type { InputChartRuntime } from './types';

/**
 * 将 Chart 运行时输入组装为 `InputEmbedContribution`，并按节点路径绑定已准备好的 Plot 数据
 * @param runtime 包含 Source、数据集、provider 与可选面板配置的运行时输入
 * @returns 供 Core 场景编译消费的 `InputEmbedContribution`
 */
export const lowerChartInput = (runtime: InputChartRuntime): InputEmbedContribution => {
  const node = wrapChartPanel(runtime.source, runtime.panel);
  return {
    node,
    providerDependencies: buildChartProviderContribution(runtime),
    ...(runtime.preparedData === undefined
      ? {}
      : { runtimeInputs: [{ path: node === runtime.source ? [] : ['children', 0], input: runtime.preparedData }] }),
  };
};
