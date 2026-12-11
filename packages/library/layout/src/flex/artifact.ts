import type { LayoutAxisSpan, LayoutRect, LayoutSpacingArtifact } from '../_layout';
import { appendAxisSpacingSegments, createLayoutArtifactItem, rectAxis, sortLayoutSpacing } from '../_layout';
import type { FlexAxes, FlexLineState, MeasuredFlexItem, PlacedFlexItem } from './layout-state';
import type { FlexLayoutArtifact } from './schema';

/** 从最终放置记录投影 Flex 的只读布局产物，不再测量子项 */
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
  placedBySource: ReadonlyArray<PlacedFlexItem>;
  allocation: LayoutRect;
  content: LayoutRect;
  measured: ReadonlyArray<MeasuredFlexItem>;
  axes: FlexAxes;
  physicalLines: ReadonlyArray<FlexLineState>;
  mainContent: LayoutAxisSpan;
  crossContent: LayoutAxisSpan;
  mainGap: number;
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
