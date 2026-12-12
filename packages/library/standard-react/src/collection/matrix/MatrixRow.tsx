import type { FC, ReactNode } from 'react';

import { StandardDisplayName } from '../../display-name';
import { invalidCellAuthoring } from '../cell';

/** 矩阵单行分组标记组件 `MatrixRow` 的属性，用于按行组织 `MatrixCell` 子节点 */
export type MatrixRowProps = {
  /** 当前行内按列顺序排列的 `MatrixCell` 声明（允许通过 `Fragment` 分组） */
  children?: ReactNode;
};

/**
 * 在 `Matrix` 中以 JSX 方式划分单行单元格的标记组件，由父级 `Matrix` 统一收集为二维行数组
 * @description 必须作为 `Matrix` 的直属子节点使用，且其直属子节点仅接受 `MatrixCell`（均允许通过 `Fragment` 分组）
 * @throws {RetikzStandardError} 脱离直属 `Matrix` 容器直接渲染时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
export const MatrixRow: FC<MatrixRowProps> = () => invalidCellAuthoring('MatrixRow must be a direct child of Matrix.');
MatrixRow.displayName = StandardDisplayName.MatrixRow;
