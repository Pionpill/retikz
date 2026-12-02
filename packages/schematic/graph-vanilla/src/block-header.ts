import { blockHeaderProviderKey } from '@retikz/graph';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import { blockHeaderEmbedKind } from './constants';
import { createGraphInputEmbed } from './input-embed';
import type { InputBlockHeader, InputGraphChild, WithoutInputType } from './normalize';
import { createGraphProviderDependencies } from './providers';
import { normalizeGraphAuthoringChildren } from './semantic-children';

/** Block Header embed 的 Source authoring 输入 */
export type BlockHeaderOptions = WithoutInputType<InputBlockHeader>;

/** Block Header Source 的 InputEmbed adapter */
export const blockHeaderInputEmbedAdapter: InputEmbedAdapter<BlockHeaderOptions> = {
  kind: blockHeaderEmbedKind,
  lower: (props, context) => {
    const inputOf = (inputProps: BlockHeaderOptions): InputBlockHeader => {
      return { type: 'blockHeader', ...inputProps };
    };

    const input = inputOf(props);
    const slots: Array<InputGraphChild> = [];
    if (input.icon !== undefined) slots.push(input.icon);
    if (input.trail !== undefined) slots.push(input.trail);
    const normalized = normalizeGraphAuthoringChildren(slots, context, 'BlockHeader slots', index => [
      input.icon !== undefined && index === 0 ? 'icon' : 'trail',
    ]);
    const dependencies = createGraphProviderDependencies(blockHeaderProviderKey, {}, normalized.providerRoots);

    return {
      node: normalized.normalizers.normalizeBlockHeader(input),
      providerDependencies: {
        roots: [...dependencies.roots, ...(normalized.nested?.providerDependencies.roots ?? [])],
        providers: [...dependencies.providers, ...(normalized.nested?.providerDependencies.providers ?? [])],
      },
      ...(normalized.runtimeInputs === undefined ? {} : { runtimeInputs: normalized.runtimeInputs }),
      ...(normalized.nested === undefined ? {} : { authoringSites: normalized.nested.authoringSites }),
    };
  },
};

/** 创建 Block Header Source 的 authoring embed 节点 */
export const blockHeader = (input: BlockHeaderOptions) =>
  createGraphInputEmbed(blockHeaderInputEmbedAdapter, input, undefined);
