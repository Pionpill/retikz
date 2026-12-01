import type { GraphDefinitionOptions } from '@retikz/graph';
import { graphProviderKey } from '@retikz/graph';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import { graphEmbedKind } from './constants';
import { createGraphInputEmbed } from './input-embed';
import type { InputGraph, WithoutInputType } from './normalize';
import { createGraphProviderDependencies, graphDefinitionOptionsOf } from './providers';
import { normalizeGraphAuthoringChildren } from './semantic-children';

/** Graph embed 同时携带 Source authoring 输入与当前 definition options */
export type GraphOptions = WithoutInputType<InputGraph> & GraphDefinitionOptions;

/** Graph Source root 的 InputEmbed adapter */
export const graphInputEmbedAdapter: InputEmbedAdapter<GraphOptions> = {
  kind: graphEmbedKind,
  lower: (props, context) => {
    const definitions = graphDefinitionOptionsOf(props);
    const input: InputGraph = { ...props, type: 'graph' };
    for (const key of Object.keys(definitions)) Reflect.deleteProperty(input, key);
    const normalized = normalizeGraphAuthoringChildren(input.children ?? [], context, 'Graph.children');
    const dependencies = createGraphProviderDependencies(graphProviderKey, definitions, normalized.providerRoots);

    return {
      node: normalized.normalizers.normalizeGraph(input),
      providerDependencies: {
        roots: [...dependencies.roots, ...(normalized.nested?.providerDependencies.roots ?? [])],
        providers: [...dependencies.providers, ...(normalized.nested?.providerDependencies.providers ?? [])],
      },
      ...(normalized.runtimeInputs === undefined ? {} : { runtimeInputs: normalized.runtimeInputs }),
      ...(normalized.nested === undefined ? {} : { authoringSites: normalized.nested.authoringSites }),
    };
  },
};

/** 创建 Graph Source root 的 authoring embed 节点 */
export const graph = (input: GraphOptions) => createGraphInputEmbed(graphInputEmbedAdapter, input, input.id);
