import { LayoutAlignmentGuideDimension } from '@retikz/core';

import type { LayoutAxisSpan, LayoutRect, LayoutSpacingArtifact } from '../_layout';
import { appendAxisSpacingSegments, createLayoutArtifactItem, sortLayoutSpacing } from '../_layout';
import type { MeasuredGridItem, PlacedGridItem } from './layout-state';
import type { CanonicalGridLayout } from './resolve';
import type { GridLayoutArtifact } from './schema';

/** 从最终放置记录投影 Grid 的只读布局产物，不再测量子项 */
export const createGridLayoutArtifact = ({
  placedBySource,
  allocation,
  content,
  node,
  measured,
  positionedRows,
  positionedColumns,
}: {
  placedBySource: ReadonlyArray<PlacedGridItem>;
  allocation: LayoutRect;
  content: LayoutRect;
  node: CanonicalGridLayout;
  measured: ReadonlyArray<MeasuredGridItem>;
  positionedRows: ReadonlyArray<LayoutAxisSpan>;
  positionedColumns: ReadonlyArray<LayoutAxisSpan>;
}): GridLayoutArtifact => {
  const items = placedBySource.map((placed, sourceIndex) => ({
    ...createLayoutArtifactItem({
      key: measured[sourceIndex].authored.key,
      sourceIndex,
      margin: placed.margin,
      slotBounds: placed.slotBounds,
      result: placed.result,
      translation: placed.translation,
    }),
    column: placed.columnStart,
    row: placed.rowStart,
    columnSpan: placed.columnSpan,
    rowSpan: placed.rowSpan,
  }));

  const trackArtifacts = (positioned: ReadonlyArray<LayoutAxisSpan>) =>
    positioned.map(track => ({
      start: track.start,
      size: track.size,
    }));

  const spacing: Array<LayoutSpacingArtifact> = [];
  appendAxisSpacingSegments(spacing, {
    axis: LayoutAlignmentGuideDimension.X,
    segments: positionedColumns,
    containerStart: content.x,
    containerSize: content.width,
    crossStart: content.y,
    crossSize: content.height,
    gap: node.columnGap,
  });
  appendAxisSpacingSegments(spacing, {
    axis: LayoutAlignmentGuideDimension.Y,
    segments: positionedRows,
    containerStart: content.y,
    containerSize: content.height,
    crossStart: content.x,
    crossSize: content.width,
    gap: node.rowGap,
  });

  return {
    kind: 'grid',
    container: { allocationBounds: allocation, contentBounds: content },
    items,
    columns: trackArtifacts(positionedColumns),
    rows: trackArtifacts(positionedRows),
    spacing: sortLayoutSpacing(spacing),
  };
};
