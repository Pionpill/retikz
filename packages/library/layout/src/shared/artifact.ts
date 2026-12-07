import type { BuiltinLayoutAlignmentGuideName, LayoutChildResult } from '@retikz/core';
import { LayoutAlignmentGuideDimension } from '@retikz/core';
import { mergeBoundsRects } from '@retikz/math';

import type { LayoutAlignment } from './constants';
import { LayoutOverflow, LayoutSpacingKind } from './constants';
import { layoutEpsilon } from './distribution';
import type { LayoutAxisSpan, LayoutInsets, LayoutRect } from './geometry';
import { alignedSlotStart, outsetLayoutRect, rectAxis } from './geometry';
import { findAlignmentGuidePosition } from './measurement';
import type {
  LayoutArtifactAlignmentGuide,
  LayoutArtifactContainer,
  LayoutArtifactItemBase,
  LayoutArtifactRect,
  LayoutSpacingArtifact,
} from './types';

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
  /** 用于计算可见范围的容器分配边界 */
  containerAllocation: LayoutRect;
  /** 超出容器时的可见或裁剪策略 */
  overflow: LayoutOverflow;
  /** 当前子项参与的可选对齐线说明 */
  alignmentGuide?: LayoutArtifactAlignmentGuide;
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

/** 求两个 rect 的正面积交集，无正面积时返回 null */
const intersectLayoutArtifactRects = (
  first: LayoutArtifactRect,
  second: LayoutArtifactRect,
): LayoutArtifactRect | null => {
  const x = Math.max(first.x, second.x);
  const y = Math.max(first.y, second.y);
  const maxX = Math.min(first.x + first.width, second.x + second.width);
  const maxY = Math.min(first.y + first.height, second.y + second.height);
  if (maxX <= x || maxY <= y) return null;

  return { x, y, width: maxX - x, height: maxY - y };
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

/** 读取实际采用的纵轴 baseline guide 或 allocation edge fallback */
export const createLayoutArtifactAlignmentGuide = (
  result: LayoutChildResult,
  translation: { x: number; y: number },
  name: BuiltinLayoutAlignmentGuideName,
  dimension: LayoutAlignmentGuideDimension = LayoutAlignmentGuideDimension.Y,
): LayoutArtifactAlignmentGuide => {
  const found = findAlignmentGuidePosition(result, dimension, name);

  return {
    name,
    position: found.position + (dimension === 'x' ? translation.x : translation.y),
    fallback: !found.real,
  };
};

/** 从 final slot、真实 bounds 与 overflow policy 构造共享 item artifact */
export const createLayoutArtifactItem = (input: InputLayoutArtifactItem): LayoutArtifactItemBase => {
  const allocationBounds = translateLayoutRect(input.result.allocationBounds, input.translation);
  const visualBounds = translateLayoutRect(input.result.visualBounds, input.translation);

  const outsideAxis = (rect: LayoutArtifactRect, slot: LayoutRect, axis: LayoutAlignmentGuideDimension): boolean => {
    const rectSpan = rectAxis(rect, axis);
    const slotSpan = rectAxis(slot, axis);
    const epsilon = Math.max(
      layoutEpsilon(rectSpan.start, slotSpan.start),
      layoutEpsilon(rectSpan.size, slotSpan.size),
    );

    return (
      rectSpan.start < slotSpan.start - epsilon ||
      rectSpan.start + rectSpan.size > slotSpan.start + slotSpan.size + epsilon
    );
  };

  const outsideAxisExactly = (
    rect: LayoutArtifactRect,
    slot: LayoutRect,
    axis: LayoutAlignmentGuideDimension,
  ): boolean => {
    const rectSpan = rectAxis(rect, axis);
    const slotSpan = rectAxis(slot, axis);

    return rectSpan.start < slotSpan.start || rectSpan.start + rectSpan.size > slotSpan.start + slotSpan.size;
  };

  const allocationOverflow = {
    x: outsideAxis(allocationBounds, input.slotBounds, 'x'),
    y: outsideAxis(allocationBounds, input.slotBounds, 'y'),
  };
  const visualOverflow = {
    x: outsideAxis(visualBounds, input.slotBounds, 'x'),
    y: outsideAxis(visualBounds, input.slotBounds, 'y'),
  };
  const hasPositiveVisualArea = visualBounds.width > 0 && visualBounds.height > 0;
  const visibleBounds = !hasPositiveVisualArea
    ? null
    : input.overflow === LayoutOverflow.Visible
      ? visualBounds
      : intersectLayoutArtifactRects(visualBounds, input.containerAllocation);
  const clipped =
    input.overflow === LayoutOverflow.Clip &&
    hasPositiveVisualArea &&
    (outsideAxisExactly(visualBounds, input.containerAllocation, 'x') ||
      outsideAxisExactly(visualBounds, input.containerAllocation, 'y'));

  return {
    key: input.key,
    sourceIndex: input.sourceIndex,
    marginBounds: outsetLayoutRect(input.slotBounds, input.margin),
    slotBounds: input.slotBounds,
    allocationBounds,
    visualBounds,
    visibleBounds,
    translation: input.translation,
    overflow: { allocation: allocationOverflow, visual: visualOverflow, clipped },
    ...(input.alignmentGuide === undefined ? {} : { alignmentGuide: input.alignmentGuide }),
  };
};

/** 从 item artifacts 汇总 container geometry 与可见区域 */
export const createLayoutArtifactContainer = (
  allocationBounds: LayoutRect,
  contentBounds: LayoutRect,
  items: ReadonlyArray<LayoutArtifactItemBase>,
): LayoutArtifactContainer => {
  const visualBounds = unionLayoutArtifactRects(items.map(item => item.visualBounds));
  const visibleItemBounds = items.flatMap(item => (item.visibleBounds === null ? [] : [item.visibleBounds]));
  const visibleBounds = visibleItemBounds.length === 0 ? null : unionLayoutArtifactRects(visibleItemBounds);

  return { allocationBounds, contentBounds, visualBounds, visibleBounds };
};
