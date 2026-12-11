import type { IRNode } from '@retikz/core';

import type { InputBranchLayout } from '../contract';
import type { IRBranchDiagram } from '../schema';

/** 校验引用并完成拓扑排序后的规范分支图模型 */
export type CanonicalBranchDiagram = Readonly<{
  /** 原始分支图 IR 输入 */
  source: IRBranchDiagram;
  /** 按稳定拓扑序排列、且已补全默认形状与尺寸的 Core Node 列表 */
  nodes: ReadonlyArray<
    IRNode & {
      /** 与分支引用和布局输出对应的唯一节点标识 */
      id: string;
    }
  >;
  /** 已补全方向与净间距默认值的布局配置 */
  layout: InputBranchLayout['layout'];
}>;
