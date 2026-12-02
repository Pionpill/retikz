import type { FlowDiagramDefinitionOptions } from '@retikz/diagram/flow';
import { createFlowDiagramProviderContribution } from '@retikz/diagram/flow';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import { flowDiagramEmbedKind } from './constants';
import type { InputFlowDiagram } from './normalize';
import { normalizeFlowDiagram } from './normalize';
import { flowDiagramDefinitionOptionsOf } from './providers';

/** Flow Diagram embed 同时携带 Source authoring 输入与 definitions */
export type FlowDiagramOptions = InputFlowDiagram & FlowDiagramDefinitionOptions;

/** Flow Diagram Source root 的 InputEmbed adapter */
export const flowDiagramInputEmbedAdapter: InputEmbedAdapter<FlowDiagramOptions> = {
  kind: flowDiagramEmbedKind,
  lower: props => {
    const definitions = flowDiagramDefinitionOptionsOf(props);
    const input = { ...props };
    for (const key of Object.keys(definitions)) Reflect.deleteProperty(input, key);
    return {
      node: normalizeFlowDiagram(input),
      providerDependencies: createFlowDiagramProviderContribution(definitions),
    };
  },
};

/**
 * 创建 Flow Diagram Source root 的 authoring embed 节点
 * @param input Flow 声明与运行时扩展；由 adapter 在编译时组装 Source 和 provider
 * @returns 保留 input 对象引用的 embed 节点，不在此处执行布局
 */
export const flowDiagram = (input: FlowDiagramOptions): InputEmbed<FlowDiagramOptions> =>
  embed({
    adapter: flowDiagramInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
