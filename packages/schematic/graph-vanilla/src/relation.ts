import { relationProviderKey } from '@retikz/graph';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import { relationEmbedKind } from './constants';
import { createGraphInputEmbed } from './input-embed';
import type { InputRelation, WithoutInputType } from './normalize';
import { normalizeRelation } from './normalize';
import { createGraphProviderDependencies } from './providers';

/** Relation embed 的 Source authoring 输入 */
export type RelationOptions = WithoutInputType<InputRelation>;

const inputOf = (props: RelationOptions): InputRelation => {
  return { type: 'relation', ...props };
};

/** Relation Source 的 InputEmbed adapter */
export const relationInputEmbedAdapter: InputEmbedAdapter<RelationOptions> = {
  kind: relationEmbedKind,
  lower: props => ({
    node: normalizeRelation(inputOf(props)),
    providerDependencies: createGraphProviderDependencies(relationProviderKey),
  }),
};

/**
 * 创建 Relation Source 的 authoring embed 节点
 * @param input 关系编写字段，端点可使用 id 字符串，路径可使用 way
 * @returns 供 Vanilla 内容树使用的 embed 节点，由 relationInputEmbedAdapter 转换为 Relation Source
 */
export const relation = (input: RelationOptions) => createGraphInputEmbed(relationInputEmbedAdapter, input, input.id);
