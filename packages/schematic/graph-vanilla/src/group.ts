import { groupProviderKey } from '@retikz/graph';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import { groupEmbedKind } from './constants';
import { createGraphInputEmbed } from './input-embed';
import type { InputGroup, WithoutInputType } from './normalize';
import { createGraphProviderDependencies } from './providers';
import { normalizeGraphAuthoringChildren } from './semantic-children';

/** `group()` 接收的分组配置项 */
export type GroupOptions = WithoutInputType<InputGroup>;

const inputOf = (props: GroupOptions): InputGroup => {
  return { type: 'group', ...props };
};

/** 将 Vanilla 分组嵌入节点转换为 Graph 分组 IR 并收集依赖提供者的适配器 */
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

/**
 * 创建 Graph 分组嵌入节点，用于在 Vanilla 场景中包裹带外框的子图内容
 *
 * @param input 分组外框、标题区、局部上下文与子节点配置
 * @returns 可供 Vanilla 场景消费的嵌入节点
 */
export const group = (input: GroupOptions) => createGraphInputEmbed(groupInputEmbedAdapter, input, input.id);
