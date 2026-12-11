import type { LayoutAlignmentGuideDimension, LayoutChildResult } from '@retikz/core';

import type { KeyedLayoutItem, LayoutAlignment, LayoutInsets, LayoutRect } from '../_layout';
import type { CanonicalFlexLayoutItem } from './resolve';

/** Flex 主轴与交叉轴对应的物理坐标轴 */
export type FlexAxes = {
  main: LayoutAlignmentGuideDimension;
  cross: LayoutAlignmentGuideDimension;
};

/** 主轴基础尺寸与约束已确定的 Flex 子项 */
export type MeasuredFlexItem = {
  authored: KeyedLayoutItem<CanonicalFlexLayoutItem>;
  sourceIndex: number;
  flexBaseSlot: number;
  effectiveMin: number;
};

/** 从分行求解至最终定位共用的行尺寸及基线 */
export type FlexLineState = {
  itemIndexes: ReadonlyArray<number>;
  mainSlots: ReadonlyArray<number>;
  mainRemaining: number;
  initialCrossSize: number;
  finalCrossSize: number;
  crossStart: number;
  firstTarget?: number;
  lastTarget?: number;
};

/** 完成最终试算与定位的 Flex 子项 */
export type PlacedFlexItem = {
  sourceIndex: number;
  margin: LayoutInsets;
  slotBounds: LayoutRect;
  result: LayoutChildResult;
  translation: { x: number; y: number };
  alignment: LayoutAlignment;
};
