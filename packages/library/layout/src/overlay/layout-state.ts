import type { LayoutChildResult } from '@retikz/core';

import type { KeyedLayoutItem, LayoutAlignmentWithBaseline, LayoutRect } from '../_layout';
import type { CanonicalOverlayLayoutItem } from './resolve';

/** 已完成最终尺寸试算与坐标定位的叠放子项 */
export type PlacedOverlayItem = {
  /** 已补齐标识与默认值的作者子项配置 */
  authored: KeyedLayoutItem<CanonicalOverlayLayoutItem>;
  /** 子项在作者声明列表中的零基索引 */
  sourceIndex: number;
  /** 子项在容器局部坐标系中解析后的槽位矩形 */
  slotBounds: LayoutRect;
  /** 生效的垂直对齐方式 */
  alignment: LayoutAlignmentWithBaseline;
  /** 最终定位阶段试算得到的子项布局结果 */
  result: LayoutChildResult;
  /** 将子项内容放置到最终位置的二维平移量 */
  translation: { x: number; y: number };
};
