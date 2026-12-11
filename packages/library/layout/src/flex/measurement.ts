import type {
  LayoutAlignmentGuideDimension,
  LayoutAxisProposal,
  LayoutChildResult,
  LayoutProposal,
} from '@retikz/core';

import type { LayoutInsets } from '../_layout';
import { FlexLayoutDirection } from './schema';

/**
 * 读取子项布局结果在指定物理坐标轴上的槽位尺寸
 *
 * @param result 子项的布局测量结果
 * @param axis 要读取的物理坐标轴
 * @returns 当 `axis` 为 `'x'` 时返回槽位宽度，否则返回槽位高度
 */
export const slotSizeOn = (result: LayoutChildResult, axis: LayoutAlignmentGuideDimension): number =>
  axis === 'x' ? result.slotSize.width : result.slotSize.height;

/**
 * 将主轴与交叉轴的单轴尺寸提案映射为物理横纵双轴布局提案
 *
 * @param mainAxis 主轴对应的物理坐标轴
 * @param main 主轴方向的单轴尺寸提案
 * @param cross 交叉轴方向的单轴尺寸提案
 * @returns 供核心布局器使用的物理 `x`、`y` 双轴布局提案
 */
export const physicalProposal = (
  mainAxis: LayoutAlignmentGuideDimension,
  main: LayoutAxisProposal,
  cross: LayoutAxisProposal,
): LayoutProposal => (mainAxis === 'x' ? { x: main, y: cross } : { x: cross, y: main });

/**
 * 根据主轴排布方向提取子项在主轴起始侧与结束侧的外边距
 *
 * @param margin 子项的四边外边距
 * @param direction Flex 容器的主轴排布方向
 * @returns 对应方向语义下的主轴起始侧 `start` 与结束侧 `end` 外边距
 */
export const mainMarginsOf = (margin: LayoutInsets, direction: FlexLayoutDirection): { start: number; end: number } => {
  if (direction === FlexLayoutDirection.Row) return { start: margin.left, end: margin.right };
  if (direction === FlexLayoutDirection.RowReverse) return { start: margin.right, end: margin.left };
  if (direction === FlexLayoutDirection.Column) return { start: margin.top, end: margin.bottom };

  return { start: margin.bottom, end: margin.top };
};

/**
 * 提取子项在交叉轴物理起点侧与终点侧的外边距
 *
 * @param margin 子项的四边外边距
 * @param crossAxis 交叉轴对应的物理坐标轴
 * @returns 交叉轴起点侧 `start` 与终点侧 `end` 的外边距
 */
export const crossMarginsOf = (
  margin: LayoutInsets,
  crossAxis: LayoutAlignmentGuideDimension,
): { start: number; end: number } =>
  crossAxis === 'x' ? { start: margin.left, end: margin.right } : { start: margin.top, end: margin.bottom };
