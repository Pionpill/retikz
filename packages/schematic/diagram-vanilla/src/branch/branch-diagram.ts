import type { BranchDiagramDefinitionOptions } from '@retikz/diagram/branch';
import { createBranchDiagramProviderContribution } from '@retikz/diagram/branch';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import { branchDiagramEmbedKind } from './constants';
import type { InputBranchDiagram } from './normalize';
import { normalizeBranchDiagram } from './normalize';
import { branchDiagramDefinitionOptionsOf } from './providers';

/** Branch Diagram embed 同时携带 Source authoring 输入与 definitions */
export type BranchDiagramOptions = InputBranchDiagram & BranchDiagramDefinitionOptions;

/** Branch Diagram Source root 的 InputEmbed adapter */
export const branchDiagramInputEmbedAdapter: InputEmbedAdapter<BranchDiagramOptions> = {
  kind: branchDiagramEmbedKind,
  lower: props => {
    const definitions = branchDiagramDefinitionOptionsOf(props);
    const input = { ...props };
    for (const key of Object.keys(definitions)) Reflect.deleteProperty(input, key);
    return {
      node: normalizeBranchDiagram(input),
      providerDependencies: createBranchDiagramProviderContribution(definitions),
    };
  },
};

/**
 * 创建 Branch Diagram Source root 的 authoring embed 节点
 * @param input Branch 声明与运行时扩展；由 adapter 在编译时组装 Source 和 provider
 * @returns 保留 input 对象引用的 embed 节点，不在此处执行布局
 */
export const branchDiagram = (input: BranchDiagramOptions): InputEmbed<BranchDiagramOptions> =>
  embed({
    adapter: branchDiagramInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
