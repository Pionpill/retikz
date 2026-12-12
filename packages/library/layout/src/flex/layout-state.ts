import type { LayoutAlignmentGuideDimension, LayoutChildResult } from '@retikz/core';

import type { KeyedLayoutItem, LayoutAlignmentWithBaseline, LayoutInsets, LayoutRect } from '../_layout';
import type { CanonicalFlexLayoutItem } from './resolve';

/** Flex 主轴与交叉轴对应的物理坐标轴 */
export type FlexAxes = {
  /** 主轴对应的物理坐标轴 */
  main: LayoutAlignmentGuideDimension;
  /** 交叉轴对应的物理坐标轴 */
  cross: LayoutAlignmentGuideDimension;
};

/** 已完成主轴基准尺寸与最小约束测量的 Flex 子项 */
export type MeasuredFlexItem = {
  /** 附带稳定键的已规范化子项配置 */
  authored: KeyedLayoutItem<CanonicalFlexLayoutItem>;
  /** 子项在原始输入列表中的零基索引 */
  sourceIndex: number;
  /** 弹性伸缩前的主轴基准槽位尺寸 */
  flexBaseSlot: number;
  /** 结合声明限制与内容最小测量值确定的主轴最小尺寸 */
  effectiveMin: number;
};

/** 从分行求解延续到最终定位的 Flex 单行状态 */
export type FlexLineState = {
  /** 当前行包含的子项原始索引列表 */
  itemIndexes: ReadonlyArray<number>;
  /** 与 `itemIndexes` 一一对应的各子项最终主轴槽位尺寸 */
  mainSlots: ReadonlyArray<number>;
  /** 分配主轴槽位后当前行剩余的可用主轴空间 */
  mainRemaining: number;
  /** 按行内子项与基线约束求得的初始交叉轴尺寸 */
  initialCrossSize: number;
  /** 应用单行填满或多行拉伸后的最终交叉轴尺寸 */
  finalCrossSize: number;
  /** 当前行在容器坐标系中的交叉轴起始位置 */
  crossStart: number;
  /** 首基线对齐目标线相对于行起始边的偏移量 */
  firstTarget?: number;
  /** 末基线对齐目标线相对于行起始边的偏移量 */
  lastTarget?: number;
};

/** 已完成最终测量与坐标定位的 Flex 子项记录 */
export type PlacedFlexItem = {
  /** 子项在原始输入列表中的零基索引 */
  sourceIndex: number;
  /** 已展开为四边数值的子项外边距 */
  margin: LayoutInsets;
  /** 子项在容器坐标系中被分配的物理槽位矩形 */
  slotBounds: LayoutRect;
  /** 子项在最终提案下的布局编译结果 */
  result: LayoutChildResult;
  /** 将子项自身分配边界对齐到目标位置所需的二维平移量 */
  translation: { x: number; y: number };
  /** 子项实际生效的交叉轴对齐方式 */
  alignment: LayoutAlignmentWithBaseline;
};
