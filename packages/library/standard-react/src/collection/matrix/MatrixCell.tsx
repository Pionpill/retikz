import type { FC } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { CellMarkerProps } from '../cell';
import { invalidCellAuthoring } from '../cell';

/**
 * `MatrixCell` 矩阵单元格标记组件的属性，用于声明单个格子的文本或图形内容、标识及局部样式与布局覆盖
 * @description `text` 与 `children` 互斥；两者同时省略时生成空单元格，提供 `children` 时必须恰好产生一个可绘制图形
 */
export type MatrixCellProps = CellMarkerProps;

/**
 * 在 `MatrixRow` 中以 JSX 方式声明单个矩阵单元格的标记组件，由父级 `Matrix` 统一收集
 * @description 必须作为 `MatrixRow` 的直属子节点使用（允许通过 `Fragment` 分组）
 * @throws {RetikzStandardError} 脱离直属 `MatrixRow` 容器直接渲染时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
export const MatrixCell: FC<MatrixCellProps> = () =>
  invalidCellAuthoring('MatrixCell must be a direct child of MatrixRow.');
MatrixCell.displayName = StandardDisplayName.MatrixCell;
