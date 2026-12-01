import { groupProviderKey } from '@retikz/graph';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import { groupEmbedKind } from './constants';
import { createGraphInputEmbed } from './input-embed';
import type { InputGroup, WithoutInputType } from './normalize';
import { createGraphProviderDependencies } from './providers';
import { normalizeGraphAuthoringChildren } from './semantic-children';

/** Group embed 的 Source authoring 输入 */
export type GroupOptions = WithoutInputType<InputGroup>;

const inputOf = (props: GroupOptions): InputGroup => {
  return { type: 'group', ...props };
};

/** Group Source 的 InputEmbed adapter */
export const groupInputEmbedAdapter: InputEmbedAdapter<GroupOptions> = {
  kind: groupEmbedKind,
  lower: (props, context) => {
    const input = inputOf(props);
    const normalized = normalizeGraphAuthoringChildren(input.children ?? [], context, 'Group.children');
    const dependencies = createGraphProviderDependencies(groupProviderKey, {}, normalized.providerRoots);

    return {
      node: normalized.normalizers.normalizeGroup(input),
      providerDependencies: {
        roots: [...dependencies.roots, ...(normalized.nested?.providerDependencies.roots ?? [])],
        providers: [...dependencies.providers, ...(normalized.nested?.providerDependencies.providers ?? [])],
      },
      ...(normalized.runtimeInputs === undefined ? {} : { runtimeInputs: normalized.runtimeInputs }),
      ...(normalized.nested === undefined ? {} : { authoringSites: normalized.nested.authoringSites }),
    };
  },
};

/** 创建 Group Source 的 authoring embed 节点 */
export const group = (input: GroupOptions) => createGraphInputEmbed(groupInputEmbedAdapter, input, input.id);
