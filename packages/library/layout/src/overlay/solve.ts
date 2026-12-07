import type { LayoutChildResult } from '@retikz/core';
import { BuiltinLayoutAlignmentGuideName, LayoutAlignmentGuideDimension } from '@retikz/core';

import type { LayoutAlignment, LayoutEdgeAlignment, LayoutRect } from '../shared';
import {
  alignAllocationInSlot,
  compensatedLayoutSum,
  contentRectOf,
  positionedLayoutSlotOf,
  structuralGuideOffsetOf,
} from '../shared';
import { LayoutSizeParticipation, OverlayPlacementKind } from './constants';
import type { CanonicalOverlayLayoutItem } from './resolve';

/** Overlay 单个 profile 的公共结构字段 */
type OverlayProfileBase = Pick<CanonicalOverlayLayoutItem, 'placement' | 'margin' | 'offset' | 'sizeParticipation'>;

/** Overlay 水平尺寸贡献的求解输入 */
export type OverlayWidthProfileItem = OverlayProfileBase & {
  /** 用于水平尺寸贡献计算的测量结果 */
  xResult: { slotSize: { width: number } };
};

/** Overlay 垂直尺寸与基线贡献的求解输入 */
export type OverlayHeightProfileItem =
  | (OverlayProfileBase & {
      /** 参与首末基线组的对齐方式 */
      alignment: BuiltinLayoutAlignmentGuideName;
      /** 基线对齐要求完整的子布局测量结果 */
      yResult: LayoutChildResult;
    })
  | (OverlayProfileBase & {
      /** 非基线的垂直边对齐方式 */
      alignment: LayoutEdgeAlignment;
      /** 仅需垂直槽位高度的测量结果 */
      yResult: { slotSize: { height: number } };
    });

/** Overlay item placement 的纯求解输入 */
type InputOverlayItemPlacement = Pick<CanonicalOverlayLayoutItem, 'placement' | 'margin' | 'offset'> & {
  /** 容器中可用于放置子项的内容矩形 */
  content: LayoutRect;
  /** 子项在水平槽位中的对齐方式 */
  justify: LayoutAlignment;
  /** 子项在垂直槽位中的对齐方式 */
  align: LayoutAlignment;
  /** 用于真实分配边界定位的子项测量结果 */
  result: LayoutChildResult;
};

/** 合并 baseline participant 的最大 ascent/descent */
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

/** 水平贡献与垂直测量无关，供完整求解和单轴请求共用 */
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

/** 求解 Overlay 单个 minimum/natural profile 的有限 content contribution */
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

/** 求解 aligned content slot 或 positioned anchored slot 的真实 allocation translation */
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

/** 按 zIndex 与 sourceIndex 返回稳定 paint order */
export const sortOverlayPaintOrder = (items: ReadonlyArray<{ sourceIndex: number; zIndex: number }>): Array<number> =>
  [...items]
    .sort((first, second) => first.zIndex - second.zIndex || first.sourceIndex - second.sourceIndex)
    .map(item => item.sourceIndex);
