import type { LayoutChildResult } from '@retikz/core';
import { BuiltinLayoutAlignmentGuideName, LayoutAlignmentGuideDimension } from '@retikz/core';

import type { LayoutAlignment, LayoutAlignmentWithBaseline, LayoutRect } from '../_layout';
import {
  alignAllocationInSlot,
  compensatedLayoutSum,
  contentRectOf,
  positionedLayoutSlotOf,
  structuralGuideOffsetOf,
} from '../_layout';
import type { CanonicalOverlayLayoutItem } from './resolve';
import { LayoutSizeParticipation, OverlayPlacementKind } from './schema';

/** 叠放尺寸轮廓计算所需的公共子项配置字段 */
type OverlayProfileBase = Pick<CanonicalOverlayLayoutItem, 'placement' | 'margin' | 'offset' | 'sizeParticipation'>;

/** 计算叠放容器水平内容宽度所需的子项输入 */
export type OverlayWidthProfileItem = OverlayProfileBase & {
  /** 子项在当前模式下的水平槽位宽度测量结果 */
  xResult: { slotSize: { width: number } };
};

/** 计算叠放容器垂直内容高度与基线度量所需的子项输入 */
export type OverlayHeightProfileItem =
  | (OverlayProfileBase & {
      /** 参与首基线或末基线对齐的垂直对齐方式 */
      alignment: BuiltinLayoutAlignmentGuideName;
      /** 基线对齐所需的完整子项布局测量结果 */
      yResult: LayoutChildResult;
    })
  | (OverlayProfileBase & {
      /** 不含基线的垂直对齐方式 */
      alignment: LayoutAlignment;
      /** 仅需垂直槽位高度的轻量测量结果 */
      yResult: { slotSize: { height: number } };
    });

/** 计算单个叠放子项槽位矩形与最终平移量所需的输入 */
type InputOverlayItemPlacement = Pick<CanonicalOverlayLayoutItem, 'placement' | 'margin' | 'offset'> & {
  /** 容器中可用于放置子项的内容区域矩形 */
  content: LayoutRect;
  /** 子项在水平槽位内生效的对齐方式 */
  justify: LayoutAlignment;
  /** 子项在垂直槽位内生效的对齐方式 */
  align: LayoutAlignmentWithBaseline;
  /** 用于定位真实分配边界的子项测量结果 */
  result: LayoutChildResult;
};

/**
 * 汇总参与同一基线对齐的对齐模式子项的最大上伸量与下伸量
 * @param items 参与容器尺寸计算的叠放子项列表
 * @param name 目标内置基线名称（首基线或末基线）
 * @returns 汇总后的最大上伸量与下伸量；无匹配参与者时返回 `undefined`
 */
const baselineMetricOf = (
  items: ReadonlyArray<OverlayHeightProfileItem>,
  name: BuiltinLayoutAlignmentGuideName,
): { ascent: number; descent: number } | undefined => {
  let ascent = 0;
  let descent = 0;
  let hasParticipant = false;

  for (const item of items) {
    if (item.placement.kind !== OverlayPlacementKind.Aligned || item.alignment !== name) continue;
    const guide = structuralGuideOffsetOf(item.yResult, LayoutAlignmentGuideDimension.Y, name);
    ascent = Math.max(ascent, item.margin.top + guide.offset);
    descent = Math.max(descent, item.yResult.slotSize.height - guide.offset + item.margin.bottom);
    hasParticipant = true;
  }

  return hasParticipant ? { ascent, descent } : undefined;
};

/**
 * 计算叠放容器在指定尺寸模式下的水平内容宽度贡献
 * @description 仅统计 `sizeParticipation` 为 `include` 的子项：对齐模式子项取槽位宽度与左右外边距之和，坐标定位子项取按锚点与偏移展开后的右边界加右侧外边距，最终取所有子项及 `0` 的最大值
 * @param items 待参与水平宽度计算的叠放子项测量记录
 * @returns 叠放容器的非负水平内容宽度
 */
export const resolveOverlayWidth = (items: ReadonlyArray<OverlayWidthProfileItem>): number => {
  let width = 0;
  for (const item of items) {
    if (item.sizeParticipation !== LayoutSizeParticipation.Include) continue;
    const slotWidth = item.xResult.slotSize.width;
    const extent =
      item.placement.kind === OverlayPlacementKind.Aligned
        ? compensatedLayoutSum([item.margin.left, slotWidth, item.margin.right])
        : item.placement.at.x + item.offset.x - item.placement.anchor.x * slotWidth + slotWidth + item.margin.right;
    width = Math.max(width, extent, 0);
  }
  return width;
};

/**
 * 计算叠放容器在指定尺寸模式下的垂直内容高度贡献及首末基线度量
 * @description 仅统计 `sizeParticipation` 为 `include` 的子项，综合对齐模式子项高度、坐标定位子项的下边界以及首末基线组的上下伸展总高度确定最终内容高度
 * @param items 待参与垂直高度计算的叠放子项测量记录
 * @returns 包含非负垂直内容高度及可选首末基线上伸、下伸度量的结果对象
 */
export const resolveOverlayHeight = (items: ReadonlyArray<OverlayHeightProfileItem>) => {
  const included = items.filter(item => item.sizeParticipation === LayoutSizeParticipation.Include);
  let height = 0;

  for (const item of included) {
    if (item.placement.kind === OverlayPlacementKind.Aligned) {
      height = Math.max(
        height,
        compensatedLayoutSum([item.margin.top, item.yResult.slotSize.height, item.margin.bottom]),
      );
      continue;
    }

    const slotHeight = item.yResult.slotSize.height;
    const slotY = item.placement.at.y + item.offset.y - item.placement.anchor.y * slotHeight;
    height = Math.max(height, slotY + slotHeight + item.margin.bottom, 0);
  }

  const firstBaseline = baselineMetricOf(included, BuiltinLayoutAlignmentGuideName.FirstBaseline);
  const lastBaseline = baselineMetricOf(included, BuiltinLayoutAlignmentGuideName.LastBaseline);
  if (firstBaseline !== undefined) height = Math.max(height, firstBaseline.ascent + firstBaseline.descent);
  if (lastBaseline !== undefined) height = Math.max(height, lastBaseline.ascent + lastBaseline.descent);

  return {
    height,
    ...(firstBaseline === undefined ? {} : { firstBaseline }),
    ...(lastBaseline === undefined ? {} : { lastBaseline }),
  };
};

/**
 * 计算单个叠放子项的解析槽位矩形以及相对容器坐标系的二维平移量
 * @description 对齐模式先按容器内容区域扣除子项外边距得到槽位，再叠加放置后偏移量；坐标定位模式依据目标点、归一化锚点、偏移量与子项槽位尺寸直接确定槽位矩形
 * @param input 子项定位模式、容器内容区域、外边距、偏移、对齐方式与测量结果
 * @returns 包含子项槽位矩形与最终二维平移量的定位结果
 */
export const placeOverlayItem = (
  input: InputOverlayItemPlacement,
): { slot: LayoutRect; translation: { x: number; y: number } } => {
  const slot: LayoutRect =
    input.placement.kind === OverlayPlacementKind.Aligned
      ? contentRectOf(input.content, input.margin)
      : positionedLayoutSlotOf({
          content: input.content,
          at: input.placement.at,
          anchor: input.placement.anchor,
          offset: input.offset,
          size: input.result.slotSize,
        });
  const base = {
    x: alignAllocationInSlot(slot, input.result.allocationBounds, 'x', input.justify),
    y: alignAllocationInSlot(slot, input.result.allocationBounds, 'y', input.align),
  };

  return {
    slot,
    translation:
      input.placement.kind === OverlayPlacementKind.Aligned
        ? { x: base.x + input.offset.x, y: base.y + input.offset.y }
        : base,
  };
};

/**
 * 按堆叠层级与作者声明顺序计算叠放子项的稳定绘制顺序
 * @description 层级值较小的子项先绘制；层级相同时保持作者声明的先后顺序
 * @param items 包含作者顺序索引与堆叠层级的子项列表
 * @returns 按最终绘制顺序排列的子项 `sourceIndex` 数组
 */
export const sortOverlayPaintOrder = (items: ReadonlyArray<{ sourceIndex: number; zIndex: number }>): Array<number> =>
  [...items]
    .sort((first, second) => first.zIndex - second.zIndex || first.sourceIndex - second.sourceIndex)
    .map(item => item.sourceIndex);
