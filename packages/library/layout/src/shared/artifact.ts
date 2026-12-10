import type { LayoutChildResult } from '@retikz/core';
import { LayoutAlignmentGuideDimension } from '@retikz/core';
import { mergeBoundsRects } from '@retikz/math';

import type { LayoutAlignment } from './constants';
import { LayoutSpacingKind } from './constants';
import type { LayoutAxisSpan, LayoutInsets, LayoutRect } from './geometry';
import { alignedSlotStart, outsetLayoutRect } from './geometry';
import type { LayoutArtifactItemBase, LayoutArtifactRect, LayoutSpacingArtifact } from './types';

/** Layout item artifact 基础字段的构造输入 */
type InputLayoutArtifactItem = Readonly<{
  /** 布局项的稳定身份键 */
  key: string;
  /** 对应作者输入数组的零基索引 */
  sourceIndex: number;
  /** 布局项的四边外边距 */
  margin: LayoutInsets;
  /** 布局为子项分配的槽位边界 */
  slotBounds: LayoutRect;
  /** 子项已完成的布局测量结果 */
  result: LayoutChildResult;
  /** 子项分配坐标到容器局部坐标的平移 */
  translation: Readonly<{
    /** 映射到容器局部坐标的水平平移量 */
    x: number;
    /** 映射到容器局部坐标的垂直平移量 */
    y: number;
  }>;
}>;

/** 在 resolved spacing 数组中追加一个正主轴长度 segment */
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

/** 把相邻物理 box 间隔拆成居中的固定 gap 与两侧 distributed segment */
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

/** 收集沿单轴排列的一组物理区间的首尾与项间 spacing segments */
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

/** 按 axis、主坐标、正交坐标与 kind 返回 canonical spacing 顺序 */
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

/** 把 child-local rect 平移到 container allocation coordinate */
const translateLayoutRect = (rect: LayoutRect, translation: { x: number; y: number }): LayoutArtifactRect => ({
  x: rect.x + translation.x,
  y: rect.y + translation.y,
  width: rect.width,
  height: rect.height,
});

/** 求一组 container-local rect 的确定 union，空集返回 canonical zero */
export const unionLayoutArtifactRects = (rects: ReadonlyArray<LayoutArtifactRect>): LayoutArtifactRect => {
  if (rects.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  if (rects.length === 1) return { ...rects[0] };

  return rects.reduce(mergeBoundsRects);
};

/** 在一个 available rect 内按 alignment 放置 proposal 解析后的真实 slot */
export const alignResolvedLayoutSlot = (
  available: LayoutRect,
  result: LayoutChildResult,
  horizontal: LayoutAlignment,
  vertical: LayoutAlignment,
): LayoutRect => ({
  x: alignedSlotStart(available.x, available.width, result.slotSize.width, horizontal),
  y: alignedSlotStart(available.y, available.height, result.slotSize.height, vertical),
  width: result.slotSize.width,
  height: result.slotSize.height,
});

/** 从 final slot 与真实 bounds 构造共享 item artifact */
export const createLayoutArtifactItem = (input: InputLayoutArtifactItem): LayoutArtifactItemBase => ({
  key: input.key,
  sourceIndex: input.sourceIndex,
  marginBounds: outsetLayoutRect(input.slotBounds, input.margin),
  slotBounds: input.slotBounds,
  allocationBounds: translateLayoutRect(input.result.allocationBounds, input.translation),
  visualBounds: translateLayoutRect(input.result.visualBounds, input.translation),
  translation: input.translation,
});
