import type { IRTree } from '@retikz/standard/collection';
import { createTree, treeProvider } from '@retikz/standard/collection';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import { standardTreeEmbedKind } from '../constants';

/** 树（Tree）组件的 Vanilla 输入类型，沿用 `IRTree` 的全部配置（包括 `root`、全局节点与连线覆盖及容器作用域属性），并省略由适配器补齐的 `namespace` 与 `type` */
export type InputTree = Omit<IRTree, 'namespace' | 'type'>;

/** 将树（`InputTree`）输入下沉为 Standard `tree` 复合节点并装配树布局 provider 依赖的 Vanilla 嵌入适配器 */
export const treeInputEmbedAdapter: InputEmbedAdapter<InputTree> = {
  kind: standardTreeEmbedKind,
  lower: props => ({
    node: createTree({ namespace: 'standard', type: 'tree', ...props }),
    providerDependencies: { roots: [treeProvider.key], providers: [treeProvider] },
  }),
};

/**
 * 创建树（Tree）组件的 Vanilla 嵌入节点，用于按层级展示静态有序树及父子连线
 * @description 若传入 `input.id`，该标识会同时用作外层嵌入节点与编译后树节点的身份标识
 * @param input 树组件配置，以 `root` 声明整棵树结构（传入 `null` 表示空树）
 * @returns 绑定 `treeInputEmbedAdapter` 的嵌入节点，并保留对 `input` 的引用；结构校验与展开在场景归一化与编译阶段执行
 */
export const tree = (input: InputTree): InputEmbed<InputTree> =>
  embed({
    adapter: treeInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
