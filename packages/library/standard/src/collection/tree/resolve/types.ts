import type { IRNode, IRPath, CompositeCompileScopeProps } from '@retikz/core';
import type { output } from 'zod';

import type { TreeLayoutSchema } from '../schema';

/** 合并全局与局部覆盖并补齐默认值后的树父子连线配置 */
export type CanonicalTreeConnection = {
  /** 连线路由方式，支持直线、两段直角折线与三段折线 */
  route: 'straight' | '-|' | '|-' | '-|-' | '|-|';
  /** 三段折线中间转折段的位置比例，仅在 `route` 为 `'-|-'` 或 `'|-|'` 时有效 */
  fraction?: number;
  /** 已补齐默认描边、填充与标记列表的非结构路径属性 */
  path: Omit<IRPath, 'type' | 'id' | 'children' | 'kind' | 'kindOptions'>;
};

/** 解析后的规范化树节点，供子树测量与排布阶段消费 */
export type CanonicalTreeItem = {
  /** 已合并默认配置、可直接交由核心渲染的节点声明 */
  node: IRNode;
  /** 从父节点指向当前节点的连线配置，`false` 表示隐藏该连线，根节点不会绘制入边 */
  connection: CanonicalTreeConnection | false;
  /** 有序子节点列表，保留原始 `null` 空占位槽 */
  children: Array<CanonicalTreeItem | null>;
};

/** 解析后的规范化树模型，已完成递归节点展开、连线继承与布局默认值补齐 */
export type CanonicalTree = {
  /** 规范化后的根节点；为 `null` 时表示空树 */
  root: CanonicalTreeItem | null;
  /** 用于测量 `null` 空占位槽尺寸的默认空节点 */
  emptyNode: IRNode;
  /** 透传给树外层容器的作用域属性 */
  scope: CompositeCompileScopeProps;
  /** 树整体的外层装饰标签 */
  label: IRNode['label'];
  /** 补齐默认值后的生长方向、相邻层级间距与兄弟子树间距 */
  layout: output<typeof TreeLayoutSchema>;
};
