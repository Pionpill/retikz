import type { IRBranch, IRBranchDiagram, IRBranchNode } from '@retikz/diagram/branch';

/** 分支节点的 Vanilla 编写输入 */
export type InputBranchNode = IRBranchNode;

/** 单条有序分支路径的 Vanilla 编写输入 */
export type InputBranch = IRBranch;

/** 分支图的 Vanilla 编写输入（省略自动填充的 `namespace` 与 `type`） */
export type InputBranchDiagram = Omit<IRBranchDiagram, 'namespace' | 'type'>;
