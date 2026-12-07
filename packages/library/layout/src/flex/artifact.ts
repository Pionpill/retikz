import type { LayoutAxisSpan, LayoutRect, LayoutSpacingArtifact } from '../shared';
import {
  LayoutAlignment,
  appendAxisSpacingSegments,
  createLayoutArtifactAlignmentGuide,
  createLayoutArtifactContainer,
  createLayoutArtifactItem,
  rectAxis,
  sortLayoutSpacing,
} from '../shared';
import type { FlexAxes, FlexLineState, MeasuredFlexItem, PlacedFlexItem } from './layout-state';
import type { CanonicalFlexLayout } from './resolve';
import type { FlexLayoutArtifact } from './types';

/** 从最终放置记录投影 Flex 的只读布局产物，不再测量子项 */
export const createFlexLayoutArtifact = ({
  placedBySource,
  allocation,
  content,
  node,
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
  node: CanonicalFlexLayout;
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

  const items = placedBySource.map((placed, sourceIndex) => {
    const authored = measured[sourceIndex].authored;
    const alignmentGuide =
      placed.alignment === LayoutAlignment.FirstBaseline || placed.alignment === LayoutAlignment.LastBaseline
        ? createLayoutArtifactAlignmentGuide(placed.result, placed.translation, placed.alignment, axes.cross)
        : undefined;

    return {
      ...createLayoutArtifactItem({
        key: authored.key,
        sourceIndex,
        margin: placed.margin,
        slotBounds: placed.slotBounds,
        result: placed.result,
        translation: placed.translation,
        containerAllocation: allocation,
        overflow: node.overflow,
        ...(alignmentGuide === undefined ? {} : { alignmentGuide }),
      }),
      line: lineIndexBySource.get(sourceIndex) ?? 0,
    };
  });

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
    container: createLayoutArtifactContainer(allocation, content, items),
    items,
    lines,
    spacing: sortLayoutSpacing(spacing),
  };
};
