import type { LayoutChildResult } from '@retikz/core';
import { LayoutAlignmentGuideDimension } from '@retikz/core';
import { mergeBoundsRects } from '@retikz/math';

import type { LayoutAlignment, LayoutAlignmentWithBaseline } from './constants';
import { LayoutSpacingKind } from './constants';
import type { LayoutAxisSpan, LayoutInsets, LayoutRect } from './geometry';
import { alignedSlotStart, outsetLayoutRect } from './geometry';
import type { LayoutArtifactItemBase, LayoutArtifactRect, LayoutSpacingArtifact } from './schema';

/**
 * 将一段正长度的间距区域追加到间距产物列表中
 * @description 当 `input.mainSize` 小于或等于 `0` 时直接忽略，不写入空区域
 * @param target 接收间距区域产物的目标数组
 * @param input 间距类型、主轴方向及主轴与交叉轴上的起止尺寸
 */
const appendLayoutSpacing = (
  target: Array<LayoutSpacingArtifact>,
  input: {
    kind: LayoutSpacingKind;
    axis: LayoutAlignmentGuideDimension;
    mainStart: number;
    mainSize: number;
    crossStart: number;
    crossSize: number;
  },
): void => {
  if (input.mainSize <= 0) return;

  target.push({
    kind: input.kind,
    axis: input.axis,
    bounds:
      input.axis === LayoutAlignmentGuideDimension.X
        ? { x: input.mainStart, y: input.crossStart, width: input.mainSize, height: input.crossSize }
        : { x: input.crossStart, y: input.mainStart, width: input.crossSize, height: input.mainSize },
  });
};

/**
 * 将相邻两项之间的空隙拆分为居中的固定间距与两侧的分布间距并追加到产物列表
 * @description 当区间长度小于或等于 `0` 时不写入任何间距；固定间距长度不超过区间总长度
 * @param target 接收间距区域产物的目标数组
 * @param input 相邻项之间的区间范围、固定间距值及交叉轴范围
 */
const appendLayoutSpacingInterval = (
  target: Array<LayoutSpacingArtifact>,
  input: {
    axis: LayoutAlignmentGuideDimension;
    start: number;
    end: number;
    gap: number;
    crossStart: number;
    crossSize: number;
  },
): void => {
  const size = input.end - input.start;
  if (size <= 0) return;

  const gapSize = Math.min(input.gap, size);
  const gapStart = input.start + (size - gapSize) / 2;
  appendLayoutSpacing(target, {
    kind: LayoutSpacingKind.Distributed,
    axis: input.axis,
    mainStart: input.start,
    mainSize: gapStart - input.start,
    crossStart: input.crossStart,
    crossSize: input.crossSize,
  });
  appendLayoutSpacing(target, {
    kind: LayoutSpacingKind.Gap,
    axis: input.axis,
    mainStart: gapStart,
    mainSize: gapSize,
    crossStart: input.crossStart,
    crossSize: input.crossSize,
  });
  appendLayoutSpacing(target, {
    kind: LayoutSpacingKind.Distributed,
    axis: input.axis,
    mainStart: gapStart + gapSize,
    mainSize: input.end - gapStart - gapSize,
    crossStart: input.crossStart,
    crossSize: input.crossSize,
  });
};

/**
 * 收集沿单轴排列的各段区间在容器首尾及相邻项之间的间距区域
 * @description 首项之前与末项之后的剩余空间记为分布间距，相邻两项之间的空隙按固定间距居中拆分。当 `input.segments` 为空时不写入任何记录
 * @param target 接收间距区域产物的目标数组
 * @param input 主轴方向、有序区间列表、容器范围、交叉轴范围与固定间距
 */
export const appendAxisSpacingSegments = (
  target: Array<LayoutSpacingArtifact>,
  input: {
    axis: LayoutAlignmentGuideDimension;
    segments: ReadonlyArray<LayoutAxisSpan>;
    containerStart: number;
    containerSize: number;
    crossStart: number;
    crossSize: number;
    gap: number;
  },
): void => {
  if (input.segments.length === 0) return;

  appendLayoutSpacing(target, {
    kind: LayoutSpacingKind.Distributed,
    axis: input.axis,
    mainStart: input.containerStart,
    mainSize: input.segments[0].start - input.containerStart,
    crossStart: input.crossStart,
    crossSize: input.crossSize,
  });

  for (let index = 1; index < input.segments.length; index += 1) {
    const previous = input.segments[index - 1];
    appendLayoutSpacingInterval(target, {
      axis: input.axis,
      start: previous.start + previous.size,
      end: input.segments[index].start,
      gap: input.gap,
      crossStart: input.crossStart,
      crossSize: input.crossSize,
    });
  }

  const last = input.segments[input.segments.length - 1];
  appendLayoutSpacing(target, {
    kind: LayoutSpacingKind.Distributed,
    axis: input.axis,
    mainStart: last.start + last.size,
    mainSize: input.containerStart + input.containerSize - last.start - last.size,
    crossStart: input.crossStart,
    crossSize: input.crossSize,
  });
};

/**
 * 按规范顺序对间距区域列表排序并返回新数组
 * @description 排序优先级依次为主轴方向（水平优先于垂直）、主轴起点坐标、交叉轴起点坐标与间距类型（固定间距优先于分布间距）
 * @param spacing 待排序的间距区域列表
 * @returns 按规范顺序排列的间距区域新数组
 */
export const sortLayoutSpacing = (spacing: ReadonlyArray<LayoutSpacingArtifact>): Array<LayoutSpacingArtifact> =>
  [...spacing].sort((first, second) => {
    if (first.axis !== second.axis) return first.axis === LayoutAlignmentGuideDimension.X ? -1 : 1;

    const firstMain = first.axis === LayoutAlignmentGuideDimension.X ? first.bounds.x : first.bounds.y;
    const secondMain = second.axis === LayoutAlignmentGuideDimension.X ? second.bounds.x : second.bounds.y;
    if (firstMain !== secondMain) return firstMain - secondMain;

    const firstCross = first.axis === LayoutAlignmentGuideDimension.X ? first.bounds.y : first.bounds.x;
    const secondCross = second.axis === LayoutAlignmentGuideDimension.X ? second.bounds.y : second.bounds.x;
    if (firstCross !== secondCross) return firstCross - secondCross;
    if (first.kind === second.kind) return 0;

    return first.kind === LayoutSpacingKind.Gap ? -1 : 1;
  });

/**
 * 按给定偏移量平移矩形，常用于将子项局部边界转换到容器分配坐标系
 * @param rect 待平移的原始矩形
 * @param translation 水平与垂直平移量
 * @returns 平移后的矩形，宽高保持不变
 */
const translateLayoutRect = (rect: LayoutRect, translation: { x: number; y: number }): LayoutArtifactRect => ({
  x: rect.x + translation.x,
  y: rect.y + translation.y,
  width: rect.width,
  height: rect.height,
});

/**
 * 计算一组容器局部矩形的最小外接并集矩形
 * @param rects 待合并的容器局部矩形列表
 * @returns 覆盖所有输入矩形的最小外接矩形；输入为空时返回 `{ x: 0, y: 0, width: 0, height: 0 }`
 */
export const unionLayoutArtifactRects = (rects: ReadonlyArray<LayoutArtifactRect>): LayoutArtifactRect => {
  if (rects.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  if (rects.length === 1) return { ...rects[0] };

  return rects.reduce(mergeBoundsRects);
};

/**
 * 在可用矩形区域内按水平与垂直对齐方式定位子项的真实槽位
 * @param available 容器为子项预留的可用矩形区域
 * @param result 子项在提案求解后返回的布局结果，提供实际槽位尺寸
 * @param horizontal 水平方向的对齐方式
 * @param vertical 垂直方向的对齐方式
 * @returns 对齐后的子项槽位矩形
 */
export const alignResolvedLayoutSlot = (
  available: LayoutRect,
  result: LayoutChildResult,
  horizontal: LayoutAlignment,
  vertical: LayoutAlignmentWithBaseline,
): LayoutRect => ({
  x: alignedSlotStart(available.x, available.width, result.slotSize.width, horizontal),
  y: alignedSlotStart(available.y, available.height, result.slotSize.height, vertical),
  width: result.slotSize.width,
  height: result.slotSize.height,
});

/**
 * 根据子项的最终槽位、布局结果与平移量构造通用的子项布局产物
 * @param input 子项标识、作者顺序索引、外边距、最终槽位矩形、子项布局结果及最终平移量
 * @returns 包含外边距边界、槽位边界以及容器坐标系下分配边界与视觉边界的子项布局产物
 */
export const createLayoutArtifactItem = (
  input: Readonly<{
    key: string;
    sourceIndex: number;
    margin: LayoutInsets;
    slotBounds: LayoutRect;
    result: LayoutChildResult;
    translation: Readonly<{ x: number; y: number }>;
  }>,
): LayoutArtifactItemBase => ({
  key: input.key,
  sourceIndex: input.sourceIndex,
  marginBounds: outsetLayoutRect(input.slotBounds, input.margin),
  slotBounds: input.slotBounds,
  allocationBounds: translateLayoutRect(input.result.allocationBounds, input.translation),
  visualBounds: translateLayoutRect(input.result.visualBounds, input.translation),
  translation: input.translation,
});
