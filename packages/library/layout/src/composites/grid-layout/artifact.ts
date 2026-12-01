import { LayoutAlignmentGuideDimension } from '@retikz/core';

import { RetikzLayoutError, RetikzLayoutErrorCode } from '../../errors';
import type { CanonicalGridLayout } from '../../resolve/grid-layout';
import type { LayoutRect } from '../internal';
import {
  appendLayoutSpacing,
  appendLayoutSpacingInterval,
  createLayoutArtifactAlignmentGuide,
  createLayoutArtifactContainer,
  createLayoutArtifactItem,
  sortLayoutSpacing,
} from '../internal';
import type { LayoutSpacingArtifact } from '../shared';
import { LayoutAlignment, LayoutSpacingKind } from '../shared';
import { LayoutTrackSourceKind } from './constants';
import type { MeasuredGridItem, PlacedGridItem } from './layout-state';
import type { positionGridTracks } from './solve';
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
  placedBySource: ReadonlyArray<PlacedGridItem | undefined>;
  allocation: LayoutRect;
  content: LayoutRect;
  node: CanonicalGridLayout;
  measured: ReadonlyArray<MeasuredGridItem>;
  columns: ReadonlyArray<IRGridTrack>;
  rows: ReadonlyArray<IRGridTrack>;
  positionedRows: ReturnType<typeof positionGridTracks>;
  positionedColumns: ReturnType<typeof positionGridTracks>;
}): GridLayoutArtifact => {
  const items = placedBySource.map((placed, sourceIndex) => {
    if (placed === undefined) {
      throw new RetikzLayoutError({
        code: RetikzLayoutErrorCode.PipelineInvariant,
        message: 'GridLayout failed to artifact an authored item',
        details: { layout: 'grid', phase: 'artifact' },
      });
    }

    const authored = measured[sourceIndex].authored;
    const usesBaseline =
      placed.rowSpan === 1 &&
      (placed.alignment === LayoutAlignment.FirstBaseline || placed.alignment === LayoutAlignment.LastBaseline);

    return Object.freeze({
      ...createLayoutArtifactItem({
        key: authored.key,
        sourceIndex,
        margin: placed.margin,
        slotBounds: placed.slotBounds,
        result: placed.result,
        translation: placed.translation,
        containerAllocation: allocation,
        overflow: node.overflow,
        ...(usesBaseline
          ? {
              alignmentGuide: createLayoutArtifactAlignmentGuide(placed.result, placed.translation, placed.alignment),
            }
          : {}),
      }),
      column: placed.columnStart,
      row: placed.rowStart,
      columnSpan: placed.columnSpan,
      rowSpan: placed.rowSpan,
    });
  });

  const trackArtifacts = (tracks: typeof columns, positioned: typeof positionedColumns, explicitCount: number) =>
    positioned.map((track, index) =>
      Object.freeze({
        index,
        start: track.start,
        size: track.size,
        sourceKind: trackSourceKindOf(tracks[index]),
        implicit: index >= explicitCount,
      }),
    );

  const spacing: Array<LayoutSpacingArtifact> = [];

  const collectTrackSpacing = (
    axis: LayoutSpacingArtifact['axis'],
    positioned: typeof positionedColumns,
    gap: number,
  ) => {
    if (positioned.length === 0) return;

    const mainStart = axis === LayoutAlignmentGuideDimension.X ? content.x : content.y;
    const mainSize = axis === LayoutAlignmentGuideDimension.X ? content.width : content.height;
    const crossStart = axis === LayoutAlignmentGuideDimension.X ? content.y : content.x;
    const crossSize = axis === LayoutAlignmentGuideDimension.X ? content.height : content.width;
    appendLayoutSpacing(spacing, {
      kind: LayoutSpacingKind.Distributed,
      axis,
      mainStart,
      mainSize: positioned[0].start - mainStart,
      crossStart,
      crossSize,
    });

    for (let index = 1; index < positioned.length; index += 1) {
      const previous = positioned[index - 1];
      appendLayoutSpacingInterval(spacing, {
        axis,
        start: previous.start + previous.size,
        end: positioned[index].start,
        gap,
        crossStart,
        crossSize,
      });
    }

    const last = positioned.at(-1)!;
    appendLayoutSpacing(spacing, {
      kind: LayoutSpacingKind.Distributed,
      axis,
      mainStart: last.start + last.size,
      mainSize: mainStart + mainSize - last.start - last.size,
      crossStart,
      crossSize,
    });
  };

  collectTrackSpacing(LayoutAlignmentGuideDimension.X, positionedColumns, node.columnGap);
  collectTrackSpacing(LayoutAlignmentGuideDimension.Y, positionedRows, node.rowGap);

  return Object.freeze({
    kind: 'grid',
    container: createLayoutArtifactContainer(allocation, content, items),
    items,
    columns: trackArtifacts(columns, positionedColumns, node.columns.length),
    rows: trackArtifacts(rows, positionedRows, node.rows.length),
    spacing: sortLayoutSpacing(spacing),
  });
};
