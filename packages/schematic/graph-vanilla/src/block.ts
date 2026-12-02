import { blockProviderKey } from '@retikz/graph';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import { blockEmbedKind } from './constants';
import { createGraphInputEmbed } from './input-embed';
import type { InputBlock, WithoutInputType } from './normalize';
import { createGraphProviderDependencies } from './providers';
import { normalizeGraphAuthoringChildren } from './semantic-children';

/** Block embed 的 Source authoring 输入 */
export type BlockOptions = WithoutInputType<InputBlock>;

const inputOf = (props: BlockOptions): InputBlock => {
  return { type: 'block', ...props };
};

/** Block Source 的 InputEmbed adapter */
export const blockInputEmbedAdapter: InputEmbedAdapter<BlockOptions> = {
  kind: blockEmbedKind,
  lower: (props, context) => {
    const input = inputOf(props);
    const normalized = normalizeGraphAuthoringChildren(input.children ?? [], context, 'Block.children');
    const dependencies = createGraphProviderDependencies(blockProviderKey, {}, normalized.providerRoots);

    return {
      node: normalized.normalizers.normalizeBlock(input),
      providerDependencies: {
        roots: [...dependencies.roots, ...(normalized.nested?.providerDependencies.roots ?? [])],
        providers: [...dependencies.providers, ...(normalized.nested?.providerDependencies.providers ?? [])],
      },
      ...(normalized.runtimeInputs === undefined ? {} : { runtimeInputs: normalized.runtimeInputs }),
      ...(normalized.nested === undefined ? {} : { authoringSites: normalized.nested.authoringSites }),
    };
  },
};

/** 创建 Block Source 的 authoring embed 节点 */
export const block = (input: BlockOptions) => createGraphInputEmbed(blockInputEmbedAdapter, input, input.id);
