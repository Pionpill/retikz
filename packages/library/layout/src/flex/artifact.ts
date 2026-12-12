import type { LayoutAxisSpan, LayoutRect, LayoutSpacingArtifact } from '../_layout';
import { appendAxisSpacingSegments, createLayoutArtifactItem, rectAxis, sortLayoutSpacing } from '../_layout';
import type { FlexAxes, FlexLineState, MeasuredFlexItem, PlacedFlexItem } from './layout-state';
import type { FlexLayoutArtifact } from './schema';

/**
 * 根据已完成定位的子项与行信息生成 Flex 布局编译产物
 * @description 按原始输入顺序汇总子项几何记录，按交叉轴物理顺序输出各行信息，并收集主轴与交叉轴上的固定间距及分配空间段
 * @returns 包含容器边界、子项定位、物理行信息及排序后间距明细的 `FlexLayoutArtifact`
 */
export const createFlexLayoutArtifact = ({
  placedBySource,
  allocation,
  content,
  measured,
  axes,
  physicalLines,
  mainContent,
  crossContent,
  mainGap,
  crossGap,
}: {
  /** 按原始输入顺序排列的已定位 Flex 子项列表 */
  placedBySource: ReadonlyArray<PlacedFlexItem>;
  /** 容器最终分配边界矩形 */
  allocation: LayoutRect;
  /** 扣除内边距后的容器内容区域矩形 */
  content: LayoutRect;
  /** 按原始输入顺序排列的已测量 Flex 子项列表 */
  measured: ReadonlyArray<MeasuredFlexItem>;
  /** 主轴与交叉轴对应的物理坐标轴 */
  axes: FlexAxes;
  /** 已按交叉轴起始坐标升序排列的物理行状态列表 */
  physicalLines: ReadonlyArray<FlexLineState>;
  /** 容器内容区域在主轴上的起始位置与长度 */
  mainContent: LayoutAxisSpan;
  /** 容器内容区域在交叉轴上的起始位置与长度 */
  crossContent: LayoutAxisSpan;
  /** 同一行相邻子项之间的固定主轴间距 */
  mainGap: number;
  /** 相邻行之间的固定交叉轴间距 */
  crossGap: number;
}): FlexLayoutArtifact => {
  const lineIndexBySource = new Map<number, number>();
  physicalLines.forEach((line, lineIndex) =>
    line.itemIndexes.forEach(sourceIndex => lineIndexBySource.set(sourceIndex, lineIndex)),
  );

  const items = placedBySource.map((placed, sourceIndex) => ({
    ...createLayoutArtifactItem({
      key: measured[sourceIndex].authored.key,
      sourceIndex,
      margin: placed.margin,
      slotBounds: placed.slotBounds,
      result: placed.result,
      translation: placed.translation,
    }),
    line: lineIndexBySource.get(sourceIndex) ?? 0,
  }));

  const lines = physicalLines.map((line, index) => ({
    index,
    itemKeys: line.itemIndexes.map(sourceIndex => measured[sourceIndex].authored.key),
    mainAxis: axes.main,
    mainStart: mainContent.start,
    mainSize: mainContent.size,
    crossStart: line.crossStart,
    crossSize: line.finalCrossSize,
  }));

  const spacing: Array<LayoutSpacingArtifact> = [];

  for (const line of physicalLines) {
    const outer = line.itemIndexes
      .map(sourceIndex => rectAxis(items[sourceIndex].marginBounds, axes.main))
      .sort((first, second) => first.start - second.start || first.size - second.size);
    appendAxisSpacingSegments(spacing, {
      axis: axes.main,
      segments: outer,
      containerStart: mainContent.start,
      containerSize: mainContent.size,
      crossStart: line.crossStart,
      crossSize: line.finalCrossSize,
      gap: mainGap,
    });
  }

  appendAxisSpacingSegments(spacing, {
    axis: axes.cross,
    segments: physicalLines.map(line => ({ start: line.crossStart, size: line.finalCrossSize })),
    containerStart: crossContent.start,
    containerSize: crossContent.size,
    crossStart: mainContent.start,
    crossSize: mainContent.size,
    gap: crossGap,
  });

  return {
    kind: 'flex',
    container: { allocationBounds: allocation, contentBounds: content },
    items,
    lines,
    spacing: sortLayoutSpacing(spacing),
  };
};
