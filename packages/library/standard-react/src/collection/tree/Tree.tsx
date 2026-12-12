import { treeInputEmbedAdapter } from '@retikz/standard-vanilla/collection';
import type { InputTree } from '@retikz/standard-vanilla/collection';
import type { FC } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { StandardEmbeddableComponent } from '../../embeddable-component';

/**
 * 静态有序树容器 `Tree` 的组件属性，通过 `root` 属性以递归结构描述整棵树，并支持配置全局默认节点样式、父子连线与生长布局
 * @description `root` 接受纯文本叶节点字符串、带局部配置与有序子节点的递归对象，或传入 `null` 表示空树；不接受 JSX `children`
 */
export type TreeProps = InputTree & { children?: never };
const TreeComponent: FC<TreeProps> = () => null;

/**
 * 绘制静态有序树结构容器，根据 `root` 描述自动排布各级节点与父子连线
 * @description 节点外观与连线样式可通过 `defaultNode`、`defaultConnection` 统一设置，也可在具体节点对象上局部覆盖；子节点数组中的 `null` 会保留空位以维持兄弟对齐
 */
export const Tree = TreeComponent as StandardEmbeddableComponent<TreeProps>;
Tree.displayName = StandardDisplayName.Tree;
Tree.isTier2Embeddable = true;
Tree.inputEmbedAdapter = treeInputEmbedAdapter;
