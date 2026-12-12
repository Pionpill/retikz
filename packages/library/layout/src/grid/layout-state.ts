import type { LayoutChildResult } from '@retikz/core';

import type { KeyedLayoutItem, LayoutAlignmentWithBaseline, LayoutInsets, LayoutRect } from '../_layout';
import type { CanonicalGridLayoutItem } from './resolve';

/** 已分配行列轨道、等待尺寸测量与最终定位的网格子项 */
export type MeasuredGridItem = {
  /** 已补齐标识与默认值的作者子项配置 */
  authored: KeyedLayoutItem<CanonicalGridLayoutItem>;
  /** 子项在作者声明列表中的零基索引 */
  sourceIndex: number;
  /** 起始列轨道的零基索引 */
  columnStart: number;
  /** 跨越的连续列轨道数量 */
  columnSpan: number;
  /** 起始行轨道的零基索引 */
  rowStart: number;
  /** 跨越的连续行轨道数量 */
  rowSpan: number;
};

/** 已完成最终尺寸试算与坐标定位的网格子项 */
export type PlacedGridItem = Omit<MeasuredGridItem, 'authored'> & {
  /** 展开为四边数值的子项外边距 */
  margin: LayoutInsets;
  /** 子项在容器局部坐标系中解析后的槽位矩形 */
  slotBounds: LayoutRect;
  /** 生效的垂直对齐方式 */
  alignment: LayoutAlignmentWithBaseline;
  /** 最终定位阶段试算得到的子项布局结果 */
  result: LayoutChildResult;
  /** 将子项内容放置到最终位置的二维平移量 */
  translation: { x: number; y: number };
};
