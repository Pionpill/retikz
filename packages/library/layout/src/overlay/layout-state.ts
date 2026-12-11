import type { LayoutChildResult } from '@retikz/core';

import type { KeyedLayoutItem, LayoutAlignment, LayoutRect } from '../_layout';
import type { CanonicalOverlayLayoutItem } from './resolve';

/** 完成最终试算与定位的 Overlay 子项 */
export type PlacedOverlayItem = {
  authored: KeyedLayoutItem<CanonicalOverlayLayoutItem>;
  sourceIndex: number;
  slotBounds: LayoutRect;
  alignment: LayoutAlignment;
  result: LayoutChildResult;
  translation: { x: number; y: number };
};
