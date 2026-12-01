import type { LayoutChildResult } from '@retikz/core';

import type { CanonicalOverlayLayout, CanonicalOverlayLayoutItem } from '../../resolve/overlay-layout';
import type { KeyedLayoutItem, LayoutInsets, LayoutRect } from '../internal';

/** 贡献测量的固有尺寸模式 */
export type IntrinsicMode = 'minimum' | 'natural';

/** 待探测的 Overlay 子项及其作者序号 */
export type MeasuredOverlayItem = Readonly<{
  authored: KeyedLayoutItem<CanonicalOverlayLayoutItem>;
  sourceIndex: number;
  margin: LayoutInsets;
}>;

/** Overlay 单轮条件测量的两个轴结果 */
export type OverlayProfileResults = Readonly<{
  xResult: Readonly<{ slotSize: Readonly<{ width: number }> }>;
  yResult: LayoutChildResult | Readonly<{ slotSize: Readonly<{ height: number }> }>;
}>;

/** 完成最终试算与定位的 Overlay 子项 */
export type PlacedOverlayItem = Readonly<{
  authored: KeyedLayoutItem<CanonicalOverlayLayoutItem>;
  sourceIndex: number;
  margin: LayoutInsets;
  slotBounds: LayoutRect;
  alignment: CanonicalOverlayLayout['alignItems'];
  result: LayoutChildResult;
  translation: Readonly<{ x: number; y: number }>;
}>;
