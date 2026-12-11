import { relationProviderKey } from '@retikz/graph';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import { relationEmbedKind } from './constants';
import { createGraphInputEmbed } from './input-embed';
import type { InputRelation, WithoutInputType } from './normalize';
import { normalizeRelation } from './normalize';
import { createGraphProviderDependencies } from './providers';

/** `relation()` 接收的关系配置项 */
export type RelationOptions = WithoutInputType<InputRelation>;

const inputOf = (props: RelationOptions): InputRelation => {
  return { type: 'relation', ...props };
};

/** 将 Vanilla 关系嵌入节点转换为 Graph 关系 IR 并声明依赖的适配器 */
export const relationInputEmbedAdapter: InputEmbedAdapter<RelationOptions> = {
  kind: relationEmbedKind,
  lower: props => ({
    node: normalizeRelation(inputOf(props)),
    providerDependencies: createGraphProviderDependencies(relationProviderKey),
  }),
};

/**
 * 创建 Graph 关系嵌入节点，用于嵌入 Vanilla 场景或 Graph 容器中
 *
 * @param input 关系属性配置；`source`/`target` 可直接传入节点 `id` 字符串，路由支持通过 `way` 简写
 * @returns 可供 Vanilla 场景消费的嵌入节点
 */
export const relation = (input: RelationOptions) => createGraphInputEmbed(relationInputEmbedAdapter, input, input.id);
