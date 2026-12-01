import type { LayoutChildResult } from '@retikz/core';

import type { CanonicalFlexLayoutItem } from '../../resolve/flex-layout';
import type { KeyedLayoutItem, LayoutInsets, LayoutRect } from '../internal';

/** 布局的物理坐标轴 */
export type PhysicalAxis = 'x' | 'y';

/** 主轴基础尺寸与约束已确定的 Flex 子项 */
export type MeasuredFlexItem = Readonly<{
  authored: KeyedLayoutItem<CanonicalFlexLayoutItem>;
  sourceIndex: number;
  margin: LayoutInsets;
  flexBaseSlot: number;
  effectiveMin: number;
  effectiveMax?: number;
}>;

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
export type PlacedFlexItem = Readonly<{
  sourceIndex: number;
  margin: LayoutInsets;
  slotBounds: LayoutRect;
  result: LayoutChildResult;
  translation: Readonly<{ x: number; y: number }>;
  alignment: string;
}>;
