import type { FC } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { CellMarkerProps } from '../cell';
import { invalidCellAuthoring } from '../cell';

/**
 * `ChainCell` 链式单元格标记组件的属性，用于声明单个链单元的文本或图形内容、标识及局部样式与布局覆盖
 * @description `text` 与 `children` 互斥；两者同时省略时生成空单元格，提供 `children` 时必须恰好产生一个可绘制图形
 */
export type ChainCellProps = CellMarkerProps;

/**
 * 在 `Chain` 或 `ChainBranch` 中以 JSX 方式声明单个链式单元格的标记组件，由父级 `Chain` 统一收集并参与串并联连接
 * @description 必须作为 `Chain` 或 `ChainBranch` 的直属子节点使用（允许通过 `Fragment` 分组）
 * @throws {RetikzStandardError} 脱离直属 `Chain` 或 `ChainBranch` 容器直接渲染时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
export const ChainCell: FC<ChainCellProps> = () =>
  invalidCellAuthoring('ChainCell must be a direct child of Chain or ChainBranch.');
ChainCell.displayName = StandardDisplayName.ChainCell;
