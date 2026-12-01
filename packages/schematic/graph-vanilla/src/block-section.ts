import { blockSectionProviderKey } from '@retikz/graph';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import { blockSectionEmbedKind } from './constants';
import { createGraphInputEmbed } from './input-embed';
import type { InputBlockSection, WithoutInputType } from './normalize';
import { createGraphProviderDependencies } from './providers';
import { normalizeGraphAuthoringChildren } from './semantic-children';

/** Block Section embed 的 Source authoring 输入 */
export type BlockSectionOptions = WithoutInputType<InputBlockSection>;

/** Block Section Source 的 InputEmbed adapter */
export const blockSectionInputEmbedAdapter: InputEmbedAdapter<BlockSectionOptions> = {
  kind: blockSectionEmbedKind,
  lower: (props, context) => {
    const inputOf = (inputProps: BlockSectionOptions): InputBlockSection => {
      return { type: 'blockSection', ...inputProps };
    };

    const input = inputOf(props);
    const normalized = normalizeGraphAuthoringChildren(input.children ?? [], context, 'BlockSection.children');
    const dependencies = createGraphProviderDependencies(blockSectionProviderKey, {}, normalized.providerRoots);

    return {
      node: normalized.normalizers.normalizeBlockSection(input),
      providerDependencies: {
        roots: [...dependencies.roots, ...(normalized.nested?.providerDependencies.roots ?? [])],
        providers: [...dependencies.providers, ...(normalized.nested?.providerDependencies.providers ?? [])],
      },
      ...(normalized.runtimeInputs === undefined ? {} : { runtimeInputs: normalized.runtimeInputs }),
      ...(normalized.nested === undefined ? {} : { authoringSites: normalized.nested.authoringSites }),
    };
  },
};

/** 创建 Block Section Source 的 authoring embed 节点 */
export const blockSection = (input: BlockSectionOptions) =>
  createGraphInputEmbed(blockSectionInputEmbedAdapter, input, input.id);
