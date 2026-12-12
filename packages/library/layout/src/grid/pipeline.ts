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

import type { LayoutInsets, LayoutRect } from '../_layout';
import {
  LayoutAlignment,
  LayoutAlignmentWithBaseline,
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
} from '../_layout';
import { createGridLayoutArtifact } from './artifact';
import { solveGridPlacements } from './cell-placement';
import type { MeasuredGridItem, PlacedGridItem } from './layout-state';
import { resolveGridLayout } from './resolve';
import type { GridLayoutArtifact, IRGridLayout } from './schema';
import { gridSpanRange, materializeGridTracks, positionGridTracks, resolveGridRowMetrics } from './solve';
import type { GridTrackConstraint } from './tracks';
import { solveGridTracks } from './tracks';

/**
 * 计算单轴上所有轨道尺寸、相邻固定间距与容器两侧内边距的稳定总和
 * @param contributions 各条轨道的尺寸贡献列表
 * @param gap 相邻轨道之间的固定间距
 * @param paddingStart 轴起始侧的容器内边距
 * @param paddingEnd 轴结束侧的容器内边距
 * @returns 包含内边距与固定间距的单轴总贡献尺寸
 */
const totalAxisContribution = (
  contributions: ReadonlyArray<number>,
  gap: number,
  paddingStart: number,
  paddingEnd: number,
): number =>
  compensatedLayoutSum([paddingStart, paddingEnd, ...contributions, gap * Math.max(0, contributions.length - 1)]);

/**
 * 将子项槽位尺寸与外边距换算为所跨轨道需要共同承担的目标尺寸
 * @description 跨越多条轨道时，跨度内部的固定轨道间距已自然提供部分空间，因此从目标尺寸中扣除并下限截断为 0
 * @param slot 子项测量得到的槽位尺寸
 * @param axis 当前计算的坐标轴方向
 * @param margin 子项四边外边距
 * @param internalGap 所跨轨道之间的固定间距总和
 * @returns 分配给对应轨道区间的非负目标尺寸
 */
const trackTargetOf = (slot: number, axis: 'x' | 'y', margin: LayoutInsets, internalGap: number): number => {
  const marginSize = axis === 'x' ? margin.left + margin.right : margin.top + margin.bottom;
  return Math.max(0, compensatedLayoutSum([slot, marginSize, -internalGap]));
};

/**
 * 根据子项生效的对齐方式构造单轴尺寸建议
 * @description 拉伸对齐时要求子项采用精确尺寸，其余对齐方式仅限制最大可用尺寸
 * @param alignment 子项在当前轴上生效的对齐方式
 * @param size 槽位在当前轴上的可用尺寸
 * @returns 传递给子项试算的单轴尺寸建议
 */
const itemAxisProposal = (alignment: LayoutAlignmentWithBaseline, size: number): LayoutAxisProposal =>
  alignment === LayoutAlignment.Stretch ? exactAxisProposal(size) : boundedAxisProposal(size);

/**
 * 从指定物理行的单行子项中选取容器对外暴露的首基线或末基线位置
 * @description 首基线按作者声明正序查找，末基线按作者声明逆序查找，优先采用子项声明的真实基线，否则回退到稳定边界
 * @param name 需要提取的内置基线名称
 * @param items 该物理行中所有单行跨度的已定位子项
 * @returns 相对网格容器坐标系的基线垂直坐标
 */
const outgoingRowGuide = (name: BuiltinLayoutAlignmentGuideName, items: ReadonlyArray<PlacedGridItem>): number => {
  const ordered = [...items].sort((first, second) => first.sourceIndex - second.sourceIndex);
  const traversal = name === BuiltinLayoutAlignmentGuideName.FirstBaseline ? ordered : [...ordered].reverse();

  return resolveOutgoingPlacedGuide(traversal, name, 'grid');
};

/**
 * 编译网格布局节点并生成完整的布局结果与编译产物
 * @description 依次完成配置解析、单元格放置求解、列轨道与行轨道尺寸求解、子项基线与位置对齐、子项回放以及布局产物组装
 * @param sourceLayout 网格布局的声明式输入节点
 * @param context 核心编译器传入的完整布局求值上下文
 * @returns 包含布局作用域子节点、容器分配边界、对外基线引导与网格布局产物的完整编译结果
 * @throws 当子项显式放置发生禁止的重叠冲突或轨道范围超出单轴上限时抛出 `RetikzLayoutError`
 */
export function compileGridLayout(
  sourceLayout: IRGridLayout,
  context: CompositeCompileContext & { evaluation: Readonly<{ kind: 'layout' }> },
): CompositeCompileResult<GridLayoutArtifact>;
/**
 * 按求值上下文需求编译网格布局，返回完整布局结果或指定坐标轴的尺寸贡献
 * @description 当上下文仅请求单轴或双轴尺寸贡献时，会在计算出对应轴尺寸后提前返回，跳过最终子项回放与产物生成
 * @param sourceLayout 网格布局的声明式输入节点
 * @param context 核心编译器传入的布局或尺寸贡献求值上下文
 * @returns 完整布局编译结果或对应坐标轴的尺寸贡献结果
 * @throws 当子项显式放置发生禁止的重叠冲突或轨道范围超出单轴上限时抛出 `RetikzLayoutError`
 */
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
      item.rowSpan === 1 &&
      (align === LayoutAlignmentWithBaseline.FirstBaseline || align === LayoutAlignmentWithBaseline.LastBaseline);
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
      return align === LayoutAlignmentWithBaseline.FirstBaseline || align === LayoutAlignmentWithBaseline.LastBaseline;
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
    if (item.rowSpan === 1 && alignment === LayoutAlignmentWithBaseline.FirstBaseline) {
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
    } else if (item.rowSpan === 1 && alignment === LayoutAlignmentWithBaseline.LastBaseline) {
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
