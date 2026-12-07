import type {
  CompositeCompileContext,
  CompositeCompileResult,
  CompositeEvaluationResult,
  LayoutAlignmentGuide,
  LayoutAxisProposal,
  LayoutChildResult,
  LayoutProposal,
} from '@retikz/core';
import { BuiltinLayoutAlignmentGuideName, LayoutAlignmentGuideDimension, LayoutIntrinsicMode } from '@retikz/core';

import type { LayoutInsets, LayoutRect } from '../shared';
import {
  LayoutAlignment,
  alignAllocationInSlot,
  alignResolvedLayoutSlot,
  boundedAxisProposal,
  compensatedLayoutSum,
  contentRectOf,
  createEffectiveLayoutItems,
  createLayoutContributionResult,
  exactAxisProposal,
  findAlignmentGuidePosition,
  finiteAxisContentLimitOf,
  intrinsicAxisProposal,
  measureLayoutAxis,
  replayPlacedChildren,
  createLayoutScope,
  requiredSourceChildProbe,
  resolveKnownLayoutContribution,
  resolveLayoutAxisSize,
  resolveOutgoingPlacedGuide,
  structuralGuideOffsetOf,
} from '../shared';
import { createGridLayoutArtifact } from './artifact';
import { solveGridPlacements } from './cell-placement';
import type { MeasuredGridItem, PlacedGridItem } from './layout-state';
import { resolveGridLayout } from './resolve';
import { gridSpanRange, materializeGridTracks, positionGridTracks, resolveGridRowMetrics } from './solve';
import type { GridTrackConstraint } from './tracks';
import { solveGridTracks } from './tracks';
import type { GridLayoutArtifact, IRGridLayout } from './types';

/** 计算单轴轨道贡献连同固定 gap 与双侧 padding 的稳定总和 */
const totalAxisContribution = (
  contributions: ReadonlyArray<number>,
  gap: number,
  paddingStart: number,
  paddingEnd: number,
): number =>
  compensatedLayoutSum([paddingStart, paddingEnd, ...contributions, gap * Math.max(0, contributions.length - 1)]);

/** 把 slot 与 margin 转为扣除 span 内部 gaps 后的 track target */
const trackTargetOf = (slot: number, axis: 'x' | 'y', margin: LayoutInsets, internalGap: number): number => {
  const marginSize = axis === 'x' ? margin.left + margin.right : margin.top + margin.bottom;
  return Math.max(0, compensatedLayoutSum([slot, marginSize, -internalGap]));
};

/** 从 final alignment 决定 item 单轴 exact 或 bounded range proposal */
const itemAxisProposal = (alignment: LayoutAlignment, size: number): LayoutAxisProposal =>
  alignment === LayoutAlignment.Stretch ? exactAxisProposal(size) : boundedAxisProposal(size);

/** 为物理 row 选择 participant、真实 guide 或稳定 edge fallback */
const outgoingRowGuide = (name: BuiltinLayoutAlignmentGuideName, items: ReadonlyArray<PlacedGridItem>): number => {
  const ordered = [...items].sort((first, second) => first.sourceIndex - second.sourceIndex);
  const traversal = name === BuiltinLayoutAlignmentGuideName.FirstBaseline ? ordered : [...ordered].reverse();

  return resolveOutgoingPlacedGuide(traversal, name, 'grid');
};

/** 编译 Layout GridLayout 的 placement、双轴 probe、track 求解与 replay 流程 */
export function compileGridLayout(
  sourceLayout: IRGridLayout,
  context: CompositeCompileContext & { evaluation: Readonly<{ kind: 'layout' }> },
): CompositeCompileResult<GridLayoutArtifact>;
/** 根据统一求值需求返回完整布局或指定轴贡献 */
export function compileGridLayout(
  sourceLayout: IRGridLayout,
  context: CompositeCompileContext,
): CompositeEvaluationResult<GridLayoutArtifact>;
export function compileGridLayout(
  sourceLayout: IRGridLayout,
  context: CompositeCompileContext,
): CompositeEvaluationResult<GridLayoutArtifact> {
  const node = resolveGridLayout(sourceLayout);
  const knownContribution = resolveKnownLayoutContribution(context, node.size);
  if (knownContribution !== undefined) return knownContribution;
  const padding = node.padding;
  const authoredItems = createEffectiveLayoutItems(node.children);
  const placements = solveGridPlacements(
    authoredItems.map((item, sourceIndex) => ({
      key: item.key,
      sourceIndex,
      column: item.column,
      row: item.row,
    })),
    {
      explicitColumns: node.columns.length,
      explicitRows: node.rows.length,
      autoFlow: node.autoFlow,
      overlap: node.overlap,
    },
  );

  const columns = materializeGridTracks(node.columns, node.implicitColumn, placements.columnCount);
  const rows = materializeGridTracks(node.rows, node.implicitRow, placements.rowCount);
  const measured: Array<MeasuredGridItem> = authoredItems.map((authored, sourceIndex) => {
    const placement = placements.items[sourceIndex];
    return {
      authored,
      sourceIndex,
      columnStart: placement.columnStart,
      columnSpan: placement.columnSpan,
      rowStart: placement.rowStart,
      rowSpan: placement.rowSpan,
    };
  });

  const finiteYLimit = finiteAxisContentLimitOf(node.size, 'y', context.proposal.y, padding);
  const xCrossProposal =
    finiteYLimit === undefined ? intrinsicAxisProposal(LayoutIntrinsicMode.Natural) : boundedAxisProposal(finiteYLimit);
  const columnItems = measured.filter(item =>
    columns.slice(item.columnStart, item.columnStart + item.columnSpan).some(track => track.kind !== 'fixed'),
  );
  const xMinimum = columnItems.map(item =>
    measureLayoutAxis(
      context,
      item.sourceIndex,
      { x: intrinsicAxisProposal(LayoutIntrinsicMode.Minimum), y: xCrossProposal },
      'x',
    ),
  );
  const xNatural = columnItems.map(item =>
    measureLayoutAxis(
      context,
      item.sourceIndex,
      { x: intrinsicAxisProposal(LayoutIntrinsicMode.Natural), y: xCrossProposal },
      'x',
    ),
  );

  const columnConstraints: Array<GridTrackConstraint> = columnItems.map((item, index) => ({
    start: item.columnStart,
    span: item.columnSpan,
    minimum: trackTargetOf(xMinimum[index], 'x', item.authored.margin, node.columnGap * (item.columnSpan - 1)),
    natural: trackTargetOf(xNatural[index], 'x', item.authored.margin, node.columnGap * (item.columnSpan - 1)),
  }));

  const intrinsicColumns = solveGridTracks(columns, columnConstraints, {
    gap: node.columnGap,
    distribution: node.justifyContent,
  });
  const width = resolveLayoutAxisSize({
    axis: 'x',
    policy: node.size.x,
    proposal: context.proposal.x,
    minimumContribution: totalAxisContribution(
      intrinsicColumns.minimumProfile,
      node.columnGap,
      padding.left,
      padding.right,
    ),
    naturalContribution: totalAxisContribution(
      intrinsicColumns.naturalProfile,
      node.columnGap,
      padding.left,
      padding.right,
    ),
  }).allocationSize;

  if (context.evaluation.kind === 'contribution' && context.evaluation.axis === 'x')
    return { kind: 'contribution', contribution: { axis: 'x', width } };

  const preliminary = contentRectOf({ x: 0, y: 0, width, height: 0 }, padding);
  const solvedColumns = solveGridTracks(columns, columnConstraints, {
    gap: node.columnGap,
    availableSize: preliminary.width,
    distribution: node.justifyContent,
  });
  const positionedColumns = positionGridTracks(
    preliminary.x,
    solvedColumns.sizes,
    solvedColumns.leading,
    solvedColumns.between,
  );

  const rowItems = measured.filter(item =>
    rows.slice(item.rowStart, item.rowStart + item.rowSpan).some(track => track.kind !== 'fixed'),
  );
  const rowProposal = (item: MeasuredGridItem, mode: LayoutIntrinsicMode): LayoutProposal => {
    const column = gridSpanRange(positionedColumns, item.columnStart, item.columnSpan);
    const innerWidth = Math.max(0, column.size - item.authored.margin.left - item.authored.margin.right);
    return {
      x: itemAxisProposal(item.authored.justifySelf ?? node.justifyItems, innerWidth),
      y: intrinsicAxisProposal(mode),
    };
  };
  const baselineProbes = new Map<number, { minimum: LayoutChildResult; natural: LayoutChildResult }>();
  const rowConstraints: Array<GridTrackConstraint> = rowItems.map(item => {
    const align = item.authored.alignSelf ?? node.alignItems;
    const isSingleRowBaseline =
      item.rowSpan === 1 && (align === LayoutAlignment.FirstBaseline || align === LayoutAlignment.LastBaseline);
    let yMin: number;
    let yNat: number;
    if (isSingleRowBaseline) {
      const minimum = requiredSourceChildProbe(
        context,
        item.sourceIndex,
        rowProposal(item, LayoutIntrinsicMode.Minimum),
      );
      const natural = requiredSourceChildProbe(
        context,
        item.sourceIndex,
        rowProposal(item, LayoutIntrinsicMode.Natural),
      );
      baselineProbes.set(item.sourceIndex, { minimum, natural });
      yMin = minimum.slotSize.height;
      yNat = natural.slotSize.height;
    } else {
      yMin = measureLayoutAxis(context, item.sourceIndex, rowProposal(item, LayoutIntrinsicMode.Minimum), 'y');
      yNat = measureLayoutAxis(context, item.sourceIndex, rowProposal(item, LayoutIntrinsicMode.Natural), 'y');
    }

    return {
      start: item.rowStart,
      span: item.rowSpan,
      minimum: trackTargetOf(yMin, 'y', item.authored.margin, node.rowGap * (item.rowSpan - 1)),
      natural: trackTargetOf(yNat, 'y', item.authored.margin, node.rowGap * (item.rowSpan - 1)),
    };
  });
  const singleRowItems = rows.map((): Array<MeasuredGridItem> => []);
  for (const item of measured) {
    if (item.rowSpan === 1) singleRowItems[item.rowStart].push(item);
  }
  for (const [rowIndex, row] of rows.entries()) {
    if (row.kind === 'fixed') continue;
    const participants = singleRowItems[rowIndex].filter(item => {
      const align = item.authored.alignSelf ?? node.alignItems;
      return align === LayoutAlignment.FirstBaseline || align === LayoutAlignment.LastBaseline;
    });
    if (participants.length === 0) continue;
    const metrics = (mode: LayoutIntrinsicMode) =>
      resolveGridRowMetrics(
        participants.map(item => ({
          alignment: item.authored.alignSelf ?? node.alignItems,
          margin: item.authored.margin,
          result:
            baselineProbes.get(item.sourceIndex)?.[mode] ??
            requiredSourceChildProbe(context, item.sourceIndex, rowProposal(item, mode)),
        })),
      );
    rowConstraints.push({
      start: rowIndex,
      span: 1,
      minimum: metrics(LayoutIntrinsicMode.Minimum).size,
      natural: metrics(LayoutIntrinsicMode.Natural).size,
    });
  }

  const intrinsicRows = solveGridTracks(rows, rowConstraints, {
    gap: node.rowGap,
    distribution: node.alignContent,
  });
  const height = resolveLayoutAxisSize({
    axis: 'y',
    policy: node.size.y,
    proposal: context.proposal.y,
    minimumContribution: totalAxisContribution(intrinsicRows.minimumProfile, node.rowGap, padding.top, padding.bottom),
    naturalContribution: totalAxisContribution(intrinsicRows.naturalProfile, node.rowGap, padding.top, padding.bottom),
  }).allocationSize;
  if (context.evaluation.kind === 'contribution') return createLayoutContributionResult(context, width, height);
  const allocation: LayoutRect = { x: 0, y: 0, width, height };
  const content = contentRectOf(allocation, padding);
  const solvedRows = solveGridTracks(rows, rowConstraints, {
    gap: node.rowGap,
    availableSize: content.height,
    distribution: node.alignContent,
  });
  const positionedRows = positionGridTracks(content.y, solvedRows.sizes, solvedRows.leading, solvedRows.between);

  const finalResults = measured.map(item => {
    const column = gridSpanRange(positionedColumns, item.columnStart, item.columnSpan);
    const row = gridSpanRange(positionedRows, item.rowStart, item.rowSpan);
    const slot = contentRectOf(
      { x: column.start, y: row.start, width: column.size, height: row.size },
      item.authored.margin,
    );

    return requiredSourceChildProbe(context, item.sourceIndex, {
      x: itemAxisProposal(item.authored.justifySelf ?? node.justifyItems, slot.width),
      y: itemAxisProposal(item.authored.alignSelf ?? node.alignItems, slot.height),
    });
  });
  const finalRowMetrics = rows.map((_, rowIndex) => {
    const singleRow = singleRowItems[rowIndex];
    return resolveGridRowMetrics(
      singleRow.map(item => ({
        alignment: item.authored.alignSelf ?? node.alignItems,
        margin: item.authored.margin,
        result: finalResults[item.sourceIndex],
      })),
    );
  });

  const placedBySource: Array<PlacedGridItem> = measured.map(item => {
    const result = finalResults[item.sourceIndex];
    const column = gridSpanRange(positionedColumns, item.columnStart, item.columnSpan);
    const row = gridSpanRange(positionedRows, item.rowStart, item.rowSpan);
    const slot = contentRectOf(
      { x: column.start, y: row.start, width: column.size, height: row.size },
      item.authored.margin,
    );
    const justify = item.authored.justifySelf ?? node.justifyItems;
    const alignment = item.authored.alignSelf ?? node.alignItems;
    let resolvedSlot = alignResolvedLayoutSlot(slot, result, justify, alignment);
    const x = alignAllocationInSlot(slot, result.allocationBounds, 'x', justify);
    let y: number;
    if (item.rowSpan === 1 && alignment === LayoutAlignment.FirstBaseline) {
      const metrics = finalRowMetrics[item.rowStart];
      const target = row.start + (metrics.firstTarget ?? 0);
      y =
        target -
        findAlignmentGuidePosition(
          result,
          LayoutAlignmentGuideDimension.Y,
          BuiltinLayoutAlignmentGuideName.FirstBaseline,
        ).position;
      resolvedSlot = {
        ...resolvedSlot,
        y:
          target -
          structuralGuideOffsetOf(
            result,
            LayoutAlignmentGuideDimension.Y,
            BuiltinLayoutAlignmentGuideName.FirstBaseline,
          ).offset,
      };
    } else if (item.rowSpan === 1 && alignment === LayoutAlignment.LastBaseline) {
      const metrics = finalRowMetrics[item.rowStart];
      const target = row.start + row.size - (metrics.size - (metrics.lastTarget ?? metrics.size));
      y =
        target -
        findAlignmentGuidePosition(
          result,
          LayoutAlignmentGuideDimension.Y,
          BuiltinLayoutAlignmentGuideName.LastBaseline,
        ).position;
      resolvedSlot = {
        ...resolvedSlot,
        y:
          target -
          structuralGuideOffsetOf(result, LayoutAlignmentGuideDimension.Y, BuiltinLayoutAlignmentGuideName.LastBaseline)
            .offset,
      };
    } else {
      y = alignAllocationInSlot(slot, result.allocationBounds, 'y', alignment);
    }

    return {
      sourceIndex: item.sourceIndex,
      columnStart: item.columnStart,
      columnSpan: item.columnSpan,
      rowStart: item.rowStart,
      rowSpan: item.rowSpan,
      margin: item.authored.margin,
      slotBounds: resolvedSlot,
      alignment,
      result,
      translation: { x, y },
    };
  });

  const outputChildren = replayPlacedChildren(context, placedBySource);

  const rowsWithItems = positionedRows
    .map((row, rowIndex) => ({
      row,
      rowIndex,
      items: singleRowItems[rowIndex].map(item => placedBySource[item.sourceIndex]),
    }))
    .filter(value => value.items.length > 0)
    .sort((first, second) => first.row.start - second.row.start || first.rowIndex - second.rowIndex);
  let alignmentGuides: Array<LayoutAlignmentGuide> | undefined;
  if (rowsWithItems.length > 0) {
    alignmentGuides = [
      {
        name: BuiltinLayoutAlignmentGuideName.FirstBaseline,
        dimension: LayoutAlignmentGuideDimension.Y,
        position: outgoingRowGuide(BuiltinLayoutAlignmentGuideName.FirstBaseline, rowsWithItems[0].items),
      },
      {
        name: BuiltinLayoutAlignmentGuideName.LastBaseline,
        dimension: LayoutAlignmentGuideDimension.Y,
        position: outgoingRowGuide(
          BuiltinLayoutAlignmentGuideName.LastBaseline,
          rowsWithItems[rowsWithItems.length - 1].items,
        ),
      },
    ];
  }

  const artifact = createGridLayoutArtifact({
    placedBySource,
    allocation,
    content,
    node,
    measured,
    columns,
    rows,
    positionedRows,
    positionedColumns,
  });
  const scope = createLayoutScope(context, outputChildren, allocation, node.overflow, artifact);
  return {
    children: [scope],
    allocationBounds: allocation,
    ...(alignmentGuides === undefined ? {} : { alignmentGuides }),
    artifact,
  };
}
