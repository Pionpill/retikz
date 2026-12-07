import type {
  LayoutAlignmentGuideDimension,
  LayoutAxisProposal,
  LayoutChildResult,
  LayoutProposal,
} from '@retikz/core';

import type { LayoutInsets } from '../shared';
import { FlexLayoutDirection } from './constants';

/** 从无原点 slot 读取指定物理轴尺寸 */
export const slotSizeOn = (result: LayoutChildResult, axis: LayoutAlignmentGuideDimension): number =>
  axis === 'x' ? result.slotSize.width : result.slotSize.height;

/** 把 main/cross 单轴 proposal 映射回 Core 物理双轴 proposal */
export const physicalProposal = (
  mainAxis: LayoutAlignmentGuideDimension,
  main: LayoutAxisProposal,
  cross: LayoutAxisProposal,
): LayoutProposal => (mainAxis === 'x' ? { x: main, y: cross } : { x: cross, y: main });

/** 读取方向语义下的 main-start 与 main-end margin */
export const mainMarginsOf = (margin: LayoutInsets, direction: FlexLayoutDirection): { start: number; end: number } => {
  if (direction === FlexLayoutDirection.Row) return { start: margin.left, end: margin.right };
  if (direction === FlexLayoutDirection.RowReverse) return { start: margin.right, end: margin.left };
  if (direction === FlexLayoutDirection.Column) return { start: margin.top, end: margin.bottom };

  return { start: margin.bottom, end: margin.top };
};

/** 读取 cross 物理轴的 leading 与 trailing margin */
export const crossMarginsOf = (
  margin: LayoutInsets,
  crossAxis: LayoutAlignmentGuideDimension,
): { start: number; end: number } =>
  crossAxis === 'x' ? { start: margin.left, end: margin.right } : { start: margin.top, end: margin.bottom };
