import type { LayoutChildResult } from '@retikz/core';

import type { CanonicalGridLayout, CanonicalGridLayoutItem } from '../../resolve/grid-layout';
import type { KeyedLayoutItem, LayoutInsets, LayoutRect } from '../internal';

/** 轨道已分配、等待测量的 Grid 子项 */
export type MeasuredGridItem = Readonly<{
  authored: KeyedLayoutItem<CanonicalGridLayoutItem>;
  sourceIndex: number;
  margin: LayoutInsets;
  columnStart: number;
  columnSpan: number;
  rowStart: number;
  rowSpan: number;
}>;

/** 完成最终试算与定位的 Grid 子项 */
export type PlacedGridItem = Readonly<{
  sourceIndex: number;
  columnStart: number;
  columnSpan: number;
  rowStart: number;
  rowSpan: number;
  margin: LayoutInsets;
  slotBounds: LayoutRect;
  alignment: CanonicalGridLayout['alignItems'];
  result: LayoutChildResult;
  translation: Readonly<{ x: number; y: number }>;
}>;
