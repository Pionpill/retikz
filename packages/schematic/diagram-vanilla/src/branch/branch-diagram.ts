import type { BranchDiagramDefinitionOptions } from '@retikz/diagram/branch';
import { createBranchDiagramProviderContribution } from '@retikz/diagram/branch';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import { branchDiagramEmbedKind } from './constants';
import type { InputBranchDiagram } from './normalize';
import { normalizeBranchDiagram } from './normalize';
import { branchDiagramDefinitionOptionsOf } from './providers';

/** `branchDiagram()` 接收的分支图配置项，包含分支图数据与自定义扩展定义 */
export type BranchDiagramOptions = InputBranchDiagram & BranchDiagramDefinitionOptions;

/** 将 Vanilla 分支图嵌入节点转换为分支图 IR 并声明依赖提供者的适配器 */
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
 * 创建 Branch 分支图嵌入节点，用于嵌入 Vanilla 场景中
 *
 * @param input 分支图节点、分支路径、展示外框及可选扩展定义
 * @returns 可供 Vanilla 场景消费的嵌入节点
 */
export const branchDiagram = (input: BranchDiagramOptions): InputEmbed<BranchDiagramOptions> =>
  embed({
    adapter: branchDiagramInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
