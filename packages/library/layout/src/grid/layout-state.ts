import type { LayoutChildResult } from '@retikz/core';

import type { KeyedLayoutItem, LayoutAlignment, LayoutInsets, LayoutRect } from '../_layout';
import type { CanonicalGridLayoutItem } from './resolve';

/** 轨道已分配、等待测量的 Grid 子项 */
export type MeasuredGridItem = {
  authored: KeyedLayoutItem<CanonicalGridLayoutItem>;
  sourceIndex: number;
  columnStart: number;
  columnSpan: number;
  rowStart: number;
  rowSpan: number;
};

/** 完成最终试算与定位的 Grid 子项 */
export type PlacedGridItem = Omit<MeasuredGridItem, 'authored'> & {
  margin: LayoutInsets;
  slotBounds: LayoutRect;
  alignment: LayoutAlignment;
  result: LayoutChildResult;
  translation: { x: number; y: number };
};
