import { blockRowProviderKey } from '@retikz/graph';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import { blockRowEmbedKind } from './constants';
import { createGraphInputEmbed } from './input-embed';
import type { InputBlockRow, WithoutInputType } from './normalize';
import { createGraphProviderDependencies } from './providers';
import { normalizeGraphAuthoringChildren } from './semantic-children';

/** Block Row embed 的 Source authoring 输入 */
export type BlockRowOptions = WithoutInputType<InputBlockRow>;

/** Block Row Source 的 InputEmbed adapter */
export const blockRowInputEmbedAdapter: InputEmbedAdapter<BlockRowOptions> = {
  kind: blockRowEmbedKind,
  lower: (props, context) => {
    const inputOf = (inputProps: BlockRowOptions): InputBlockRow => {
      return { type: 'blockRow', ...inputProps };
    };

    const input = inputOf(props);
    const inputChildren = 'content' in input ? undefined : input.children;
    const normalized = normalizeGraphAuthoringChildren(inputChildren ?? [], context, 'BlockRow.children');
    const dependencies = createGraphProviderDependencies(blockRowProviderKey, {}, normalized.providerRoots);
    return {
      node: normalized.normalizers.normalizeBlockRow(input),
      providerDependencies: {
        roots: [...dependencies.roots, ...(normalized.nested?.providerDependencies.roots ?? [])],
        providers: [...dependencies.providers, ...(normalized.nested?.providerDependencies.providers ?? [])],
      },
      ...(normalized.runtimeInputs === undefined ? {} : { runtimeInputs: normalized.runtimeInputs }),
      ...(normalized.nested === undefined ? {} : { authoringSites: normalized.nested.authoringSites }),
    };
  },
};

/** 创建 Block Row Source 的 authoring embed 节点 */
export const blockRow = (input: BlockRowOptions) => createGraphInputEmbed(blockRowInputEmbedAdapter, input, input.id);
