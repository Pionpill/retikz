import type { InputBranch } from '@retikz/diagram-vanilla/branch';
import type { FC } from 'react';

import { DiagramDisplayName } from '../display-name';

/** `<Branch>` 声明组件属性 */
export type BranchProps = InputBranch;

/** 在 `<BranchDiagram>` 内声明一条按节点顺序连接的分支路径 */
export const Branch: FC<BranchProps> = () => null;
Branch.displayName = DiagramDisplayName.Branch;
