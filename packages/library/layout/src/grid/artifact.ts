import { LayoutAlignmentGuideDimension } from '@retikz/core';

import type { LayoutAxisSpan, LayoutRect, LayoutSpacingArtifact } from '../shared';
import {
  LayoutAlignment,
  appendAxisSpacingSegments,
  createLayoutArtifactAlignmentGuide,
  createLayoutArtifactContainer,
  createLayoutArtifactItem,
  sortLayoutSpacing,
} from '../shared';
import { LayoutTrackSourceKind } from './constants';
import type { MeasuredGridItem, PlacedGridItem } from './layout-state';
import type { CanonicalGridLayout } from './resolve';
import type { GridLayoutArtifact, IRGridTrack } from './types';

/** 把 Grid track 定义归一为公开 artifact 的稳定来源类别 */
const trackSourceKindOf = (track: IRGridTrack): LayoutTrackSourceKind => {
  if (track.kind === 'fixed') return LayoutTrackSourceKind.Fixed;
  if (track.kind === 'fraction') return LayoutTrackSourceKind.Fraction;
  if (track.kind === 'minmax') return LayoutTrackSourceKind.Minmax;

  return track.mode === 'minimum' ? LayoutTrackSourceKind.ContentMinimum : LayoutTrackSourceKind.ContentNatural;
};

/** 从最终放置记录投影 Grid 的只读布局产物，不再测量子项 */
export const createGridLayoutArtifact = ({
  placedBySource,
  allocation,
  content,
  node,
  measured,
  columns,
  rows,
  positionedRows,
  positionedColumns,
}: {
  placedBySource: ReadonlyArray<PlacedGridItem>;
  allocation: LayoutRect;
  content: LayoutRect;
  node: CanonicalGridLayout;
  measured: ReadonlyArray<MeasuredGridItem>;
  columns: ReadonlyArray<IRGridTrack>;
  rows: ReadonlyArray<IRGridTrack>;
  positionedRows: ReadonlyArray<LayoutAxisSpan>;
  positionedColumns: ReadonlyArray<LayoutAxisSpan>;
}): GridLayoutArtifact => {
  const items = placedBySource.map((placed, sourceIndex) => {
    const authored = measured[sourceIndex].authored;
    const alignmentGuide =
      placed.rowSpan === 1 &&
      (placed.alignment === LayoutAlignment.FirstBaseline || placed.alignment === LayoutAlignment.LastBaseline)
        ? createLayoutArtifactAlignmentGuide(placed.result, placed.translation, placed.alignment)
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
      column: placed.columnStart,
      row: placed.rowStart,
      columnSpan: placed.columnSpan,
      rowSpan: placed.rowSpan,
    };
  });

  const trackArtifacts = (
    tracks: ReadonlyArray<IRGridTrack>,
    positioned: ReadonlyArray<LayoutAxisSpan>,
    explicitCount: number,
  ) =>
    positioned.map((track, index) => ({
      index,
      start: track.start,
      size: track.size,
      sourceKind: trackSourceKindOf(tracks[index]),
      implicit: index >= explicitCount,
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
    container: createLayoutArtifactContainer(allocation, content, items),
    items,
    columns: trackArtifacts(columns, positionedColumns, node.columns.length),
    rows: trackArtifacts(rows, positionedRows, node.rows.length),
    spacing: sortLayoutSpacing(spacing),
  };
};
