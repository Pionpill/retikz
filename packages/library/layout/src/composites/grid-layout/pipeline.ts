import type {
  CompositeCompileContext,
  CompositeCompileResult,
  CompositeEvaluationResult,
  LayoutAlignmentGuide,
  LayoutAxisProposal,
  LayoutChildResult,
  LayoutProposal,
} from '@retikz/core';
import {
  BuiltinLayoutAlignmentGuideName,
  LayoutAlignmentGuideDimension,
  LayoutAxisProposalKind,
  LayoutChildProbeKind,
  LayoutIntrinsicMode,
} from '@retikz/core';

import { RetikzLayoutError, RetikzLayoutErrorCode } from '../../errors';
import type { CanonicalGridLayout } from '../../resolve/grid-layout';
import { resolveGridLayout } from '../../resolve/grid-layout';
import type { LayoutInsets, LayoutRect } from '../internal';
import {
  alignAllocationInSlot,
  alignResolvedLayoutSlot,
  compensatedLayoutSum,
  contentRectOf,
  createEffectiveLayoutItems,
  createLayoutContributionResult,
  layoutClipOf,
  layoutEpsilon,
  measureLayoutAxis,
  resolveKnownLayoutContribution,
  resolveLayoutAxisSize,
} from '../internal';
import type { GridTrackConstraint } from '../internal/grid-tracks';
import { solveGridTracks } from '../internal/grid-tracks';
import { LayoutAlignment, LayoutAxisSizeKind, LayoutOverflow } from '../shared';
import { createGridLayoutArtifact } from './artifact';
import type { MeasuredGridItem, PlacedGridItem } from './layout-state';
import { solveGridPlacements } from './placement';
import {
  gridItemSlot,
  gridSpanRange,
  gridStructuralGuideOffset,
  materializeGridTracks,
  positionGridTracks,
  resolveGridRowMetrics,
} from './solve';
import type { GridLayoutArtifact, IRGridLayout } from './types';

/** 创建 intrinsic 单轴 proposal */
const intrinsicProposal = (mode: 'minimum' | 'natural'): LayoutAxisProposal => ({
  kind: LayoutAxisProposalKind.Intrinsic,
  mode: mode === 'minimum' ? LayoutIntrinsicMode.Minimum : LayoutIntrinsicMode.Natural,
});

/** 创建 exact 单轴 proposal */
const exactProposal = (value: number): LayoutAxisProposal => ({ kind: LayoutAxisProposalKind.Exact, value });

/** 创建从零开始的有限 range proposal */
const boundedProposal = (max: number): LayoutAxisProposal => ({
  kind: LayoutAxisProposalKind.Range,
  min: 0,
  max,
});

/** 执行一次必需的 child probe，并在失败时保留 Core occurrence 提升错误 */
const requiredProbe = (
  context: CompositeCompileContext,
  sourceIndex: number,
  proposal: LayoutProposal,
): LayoutChildResult => {
  const probe = context.layoutChild(context.selectSourceChild(['children', sourceIndex, 'child']), proposal);
  if (probe.kind === LayoutChildProbeKind.Failed) return context.raise(probe.failure);
  return probe.result;
};

/** 计算 y policy 当前可确定的有限 content-box 上限 */
const finiteYLimitOf = (
  node: CanonicalGridLayout,
  proposal: LayoutAxisProposal,
  padding: LayoutInsets,
): number | undefined => {
  const policy = node.size.y;
  let allocation: number | undefined;
  if (policy.kind === LayoutAxisSizeKind.Fixed) {
    allocation = policy.value;
  } else if (policy.kind === LayoutAxisSizeKind.Fill) {
    allocation = resolveLayoutAxisSize({
      axis: 'y',
      policy,
      proposal,
      minimumContribution: 0,
      naturalContribution: 0,
    }).allocationSize;
  } else if (proposal.kind === LayoutAxisProposalKind.Exact) {
    allocation = resolveLayoutAxisSize({
      axis: 'y',
      policy,
      proposal,
      minimumContribution: 0,
      naturalContribution: 0,
    }).allocationSize;
  } else if (proposal.kind === LayoutAxisProposalKind.Range && proposal.max !== undefined) {
    allocation = resolveLayoutAxisSize({
      axis: 'y',
      policy,
      proposal: exactProposal(proposal.max),
      minimumContribution: 0,
      naturalContribution: 0,
    }).allocationSize;
  }

  return allocation === undefined ? undefined : Math.max(0, allocation - padding.top - padding.bottom);
};

/** 把 slot 与 margin 转为扣除 span 内部 gaps 后的 track target */
const trackTargetOf = (slot: number, axis: 'x' | 'y', margin: LayoutInsets, internalGap: number): number => {
  const marginSize = axis === 'x' ? margin.left + margin.right : margin.top + margin.bottom;
  return Math.max(0, compensatedLayoutSum([slot, marginSize, -internalGap]));
};

/** 计算一个 profile 连同 gaps 与 padding 的容器 contribution */
const axisContribution = (
  profile: ReadonlyArray<number>,
  gap: number,
  paddingStart: number,
  paddingEnd: number,
): number => compensatedLayoutSum([paddingStart, paddingEnd, ...profile, gap * Math.max(0, profile.length - 1)]);

/** 从 final alignment 决定 item 单轴 exact 或 bounded range proposal */
const itemAxisProposal = (alignment: string, size: number): LayoutAxisProposal =>
  alignment === LayoutAlignment.Stretch ? exactProposal(size) : boundedProposal(size);

import { placedGuideCoordinate } from '../internal/placed-guide';

/** 为物理 row 选择 participant、真实 guide 或稳定 edge fallback */
const outgoingRowGuide = (name: 'first-baseline' | 'last-baseline', items: ReadonlyArray<PlacedGridItem>): number => {
  const ordered = [...items].sort((first, second) => first.sourceIndex - second.sourceIndex);
  const participants = ordered.filter(item => item.alignment === name);
  if (participants.length > 0) {
    const candidates = participants.map(item => ({ item, ...placedGuideCoordinate(item, name) }));
    const canonical = candidates.find(candidate => candidate.real) ?? candidates[0];

    for (const candidate of candidates) {
      if (
        Math.abs(candidate.coordinate - canonical.coordinate) >
        layoutEpsilon(candidate.coordinate, canonical.coordinate)
      ) {
        throw new RetikzLayoutError({
          code: RetikzLayoutErrorCode.PipelineInvariant,
          message: `GridLayout ${name} participants did not resolve to one aligned coordinate`,
          details: { layout: 'grid', name, phase: 'alignment' },
        });
      }
    }

    return canonical.coordinate;
  }

  const traversal = name === BuiltinLayoutAlignmentGuideName.FirstBaseline ? ordered : [...ordered].reverse();
  const real = traversal.map(item => placedGuideCoordinate(item, name)).find(candidate => candidate.real);
  if (real !== undefined) return real.coordinate;

  const fallback = traversal[0];

  return placedGuideCoordinate(fallback, name).coordinate;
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
  const measured: ReadonlyArray<MeasuredGridItem> = authoredItems.map((authored, sourceIndex) => {
    const placement = placements.items[sourceIndex];
    return {
      authored,
      sourceIndex,
      margin: authored.margin,
      columnStart: placement.columnStart,
      columnSpan: placement.columnSpan,
      rowStart: placement.rowStart,
      rowSpan: placement.rowSpan,
    };
  });

  const finiteYLimit = finiteYLimitOf(node, context.proposal.y, padding);
  const xCrossProposal = finiteYLimit === undefined ? intrinsicProposal('natural') : boundedProposal(finiteYLimit);
  const columnItems = measured.filter(item =>
    columns.slice(item.columnStart, item.columnStart + item.columnSpan).some(track => track.kind !== 'fixed'),
  );
  const xMinimum = columnItems.map(item =>
    measureLayoutAxis(context, item.sourceIndex, { x: intrinsicProposal('minimum'), y: xCrossProposal }, 'x'),
  );
  const xNatural = columnItems.map(item =>
    measureLayoutAxis(context, item.sourceIndex, { x: intrinsicProposal('natural'), y: xCrossProposal }, 'x'),
  );

  const columnConstraints: ReadonlyArray<GridTrackConstraint> = columnItems.map((item, index) => ({
    start: item.columnStart,
    span: item.columnSpan,
    minimum: trackTargetOf(xMinimum[index], 'x', item.margin, node.columnGap * (item.columnSpan - 1)),
    natural: trackTargetOf(xNatural[index], 'x', item.margin, node.columnGap * (item.columnSpan - 1)),
  }));

  const intrinsicColumns = solveGridTracks(columns, columnConstraints, {
    gap: node.columnGap,
    distribution: node.justifyContent,
  });
  const width = resolveLayoutAxisSize({
    axis: 'x',
    policy: node.size.x,
    proposal: context.proposal.x,
    minimumContribution: axisContribution(intrinsicColumns.minimumProfile, node.columnGap, padding.left, padding.right),
    naturalContribution: axisContribution(intrinsicColumns.naturalProfile, node.columnGap, padding.left, padding.right),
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
  const rowProposal = (item: MeasuredGridItem, mode: 'minimum' | 'natural'): LayoutProposal => {
    const column = gridSpanRange(positionedColumns, item.columnStart, item.columnSpan);
    const innerWidth = Math.max(0, column.size - item.margin.left - item.margin.right);
    return {
      x: itemAxisProposal(item.authored.justifySelf ?? node.justifyItems, innerWidth),
      y: intrinsicProposal(mode),
    };
  };
  const yMinimum = rowItems.map(item =>
    measureLayoutAxis(context, item.sourceIndex, rowProposal(item, 'minimum'), 'y'),
  );
  const yNatural = rowItems.map(item =>
    measureLayoutAxis(context, item.sourceIndex, rowProposal(item, 'natural'), 'y'),
  );
  const rowConstraints: Array<GridTrackConstraint> = rowItems.map((item, index) => ({
    start: item.rowStart,
    span: item.rowSpan,
    minimum: trackTargetOf(yMinimum[index], 'y', item.margin, node.rowGap * (item.rowSpan - 1)),
    natural: trackTargetOf(yNatural[index], 'y', item.margin, node.rowGap * (item.rowSpan - 1)),
  }));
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
    const metrics = (mode: 'minimum' | 'natural') =>
      resolveGridRowMetrics(
        participants.map(item => ({
          sourceIndex: item.sourceIndex,
          alignment: item.authored.alignSelf ?? node.alignItems,
          margin: item.margin,
          result: requiredProbe(context, item.sourceIndex, rowProposal(item, mode)),
        })),
      );
    rowConstraints.push({
      start: rowIndex,
      span: 1,
      minimum: metrics('minimum').size,
      natural: metrics('natural').size,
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
    minimumContribution: axisContribution(intrinsicRows.minimumProfile, node.rowGap, padding.top, padding.bottom),
    naturalContribution: axisContribution(intrinsicRows.naturalProfile, node.rowGap, padding.top, padding.bottom),
  }).allocationSize;
  if (context.evaluation.kind === 'contribution') return createLayoutContributionResult(context, width, height);
  const allocation: LayoutRect = Object.freeze({ x: 0, y: 0, width, height });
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
    const slot = gridItemSlot({ x: column.start, y: row.start, width: column.size, height: row.size }, item.margin);

    return requiredProbe(context, item.sourceIndex, {
      x: itemAxisProposal(item.authored.justifySelf ?? node.justifyItems, slot.width),
      y: itemAxisProposal(item.authored.alignSelf ?? node.alignItems, slot.height),
    });
  });
  const finalRowMetrics = rows.map((_, rowIndex) => {
    const singleRow = singleRowItems[rowIndex];
    return resolveGridRowMetrics(
      singleRow.map(item => ({
        sourceIndex: item.sourceIndex,
        alignment: item.authored.alignSelf ?? node.alignItems,
        margin: item.margin,
        result: finalResults[item.sourceIndex],
      })),
    );
  });

  const placedBySource: Array<PlacedGridItem | undefined> = Array.from({ length: measured.length });

  const forwardedGuides: Array<LayoutAlignmentGuide> = [];
  for (const item of measured) {
    const result = finalResults[item.sourceIndex];
    const column = gridSpanRange(positionedColumns, item.columnStart, item.columnSpan);
    const row = gridSpanRange(positionedRows, item.rowStart, item.rowSpan);
    const slot = gridItemSlot({ x: column.start, y: row.start, width: column.size, height: row.size }, item.margin);
    const justify = item.authored.justifySelf ?? node.justifyItems;
    const alignment = item.authored.alignSelf ?? node.alignItems;
    let resolvedSlot = alignResolvedLayoutSlot(slot, result, justify, alignment);
    const x = alignAllocationInSlot(slot, result.allocationBounds, 'x', justify);
    let y: number;
    if (item.rowSpan === 1 && alignment === LayoutAlignment.FirstBaseline) {
      const metrics = finalRowMetrics[item.rowStart];
      const target = row.start + (metrics.firstTarget ?? 0);
      const guide = result.alignmentGuides?.find(
        value =>
          value.dimension === LayoutAlignmentGuideDimension.Y &&
          value.name === BuiltinLayoutAlignmentGuideName.FirstBaseline,
      );
      y = target - (guide?.position ?? result.allocationBounds.y);
      resolvedSlot = Object.freeze({
        ...resolvedSlot,
        y: target - gridStructuralGuideOffset(result, BuiltinLayoutAlignmentGuideName.FirstBaseline).offset,
      });
    } else if (item.rowSpan === 1 && alignment === LayoutAlignment.LastBaseline) {
      const metrics = finalRowMetrics[item.rowStart];
      const target = row.start + row.size - (metrics.size - (metrics.lastTarget ?? metrics.size));
      const guide = result.alignmentGuides?.find(
        value =>
          value.dimension === LayoutAlignmentGuideDimension.Y &&
          value.name === BuiltinLayoutAlignmentGuideName.LastBaseline,
      );
      y = target - (guide?.position ?? result.allocationBounds.y + result.allocationBounds.height);
      resolvedSlot = Object.freeze({
        ...resolvedSlot,
        y: target - gridStructuralGuideOffset(result, BuiltinLayoutAlignmentGuideName.LastBaseline).offset,
      });
    } else {
      y = alignAllocationInSlot(slot, result.allocationBounds, 'y', alignment);
    }

    const { forwardGuides, key } = item.authored;
    if (forwardGuides?.length) {
      for (const guide of result.alignmentGuides ?? []) {
        if (forwardGuides.includes(guide.name))
          forwardedGuides.push({
            name: `${key}/${guide.name}`,
            dimension: guide.dimension,
            position: guide.position + (guide.dimension === 'x' ? x : y),
          });
      }
    }
    placedBySource[item.sourceIndex] = Object.freeze({
      sourceIndex: item.sourceIndex,
      columnStart: item.columnStart,
      columnSpan: item.columnSpan,
      rowStart: item.rowStart,
      rowSpan: item.rowSpan,
      margin: item.margin,
      slotBounds: resolvedSlot,
      alignment,
      result,
      translation: Object.freeze({ x, y }),
    });
  }

  const outputChildren = placedBySource.map(placed => {
    if (placed === undefined) {
      throw new RetikzLayoutError({
        code: RetikzLayoutErrorCode.PipelineInvariant,
        message: 'GridLayout failed to place an authored item',
        details: { layout: 'grid', phase: 'placement' },
      });
    }

    return context.replay(placed.result, {
      transforms: [{ kind: 'translate', x: placed.translation.x, y: placed.translation.y }],
    });
  });
  const scope = context.createScope(
    node.overflow === LayoutOverflow.Clip ? { clip: layoutClipOf(allocation) } : {},
    outputChildren,
  );

  const rowsWithItems = positionedRows
    .map((row, rowIndex) => ({
      row,
      rowIndex,
      items: singleRowItems[rowIndex].map(item => placedBySource[item.sourceIndex]!),
    }))
    .filter(value => value.items.length > 0)
    .sort((first, second) => first.row.start - second.row.start || first.rowIndex - second.rowIndex);
  let alignmentGuides: ReadonlyArray<LayoutAlignmentGuide> | undefined;
  if (rowsWithItems.length > 0) {
    alignmentGuides = Object.freeze([
      ...forwardedGuides,
      Object.freeze({
        name: BuiltinLayoutAlignmentGuideName.FirstBaseline,
        dimension: LayoutAlignmentGuideDimension.Y,
        position: outgoingRowGuide(BuiltinLayoutAlignmentGuideName.FirstBaseline, rowsWithItems[0].items),
      }),
      Object.freeze({
        name: BuiltinLayoutAlignmentGuideName.LastBaseline,
        dimension: LayoutAlignmentGuideDimension.Y,
        position: outgoingRowGuide(BuiltinLayoutAlignmentGuideName.LastBaseline, rowsWithItems.at(-1)!.items),
      }),
    ]);
  }

  return {
    children: [scope],
    allocationBounds: allocation,
    ...(alignmentGuides === undefined ? {} : { alignmentGuides }),
    artifact: createGridLayoutArtifact({
      placedBySource,
      allocation,
      content,
      node,
      measured,
      columns,
      rows,
      positionedRows,
      positionedColumns,
    }),
  };
}
