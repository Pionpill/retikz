import type {
  LayoutAlignmentGuide,
  CompositeCompileContext,
  CompositeEvaluationResult,
  CompositeCompileResult,
  LayoutProposal,
} from '@retikz/core';
import {
  LayoutAlignmentGuideDimension,
  BuiltinLayoutAlignmentGuideName,
  LayoutAxisProposalKind,
  LayoutIntrinsicMode,
} from '@retikz/core';

import { RetikzLayoutError, RetikzLayoutErrorCode } from '../../errors';
import type { CanonicalFlexLayout } from '../../resolve/flex-layout';
import { resolveFlexLayout } from '../../resolve/flex-layout';
import type { LayoutRect } from '../internal';
import {
  compensatedLayoutSum,
  contentRectOf,
  createEffectiveLayoutItems,
  formFlexLines,
  layoutClipOf,
  layoutEpsilon,
  resolveFlexLineCrossMetrics,
  resolveFlexLineDistribution,
  resolveFlexLineMainSizes,
  resolveLayoutAxisSize,
  resolveKnownLayoutContribution,
  createLayoutContributionResult,
  measureLayoutAxis,
} from '../internal';
import { rectAxis } from '../internal';
import { placedGuideCoordinate } from '../internal/placed-guide';
import { LayoutAlignment, LayoutAxisSizeKind, LayoutOverflow } from '../shared';
import { createFlexLayoutArtifact } from './artifact';
import { FlexLayoutWrap } from './constants';
import type { MeasuredFlexItem, FlexLineState, PlacedFlexItem } from './layout-state';
import {
  slotSizeOn,
  physicalProposal,
  intrinsicProposal,
  exactProposal,
  mainMarginsOf,
  requiredProbe,
  finiteCrossLimitOf,
  definiteCrossSizeOf,
  basisCrossProposal,
  structuralGuideOffset,
  axesOf,
  crossMarginsOf,
} from './measurement';
import { placeFlexItems } from './placement';
import type { FlexLayoutArtifact, IRFlexLayout } from './types';

/** 用 item probe 结果构造 Flex main solver 输入 */
const mainSolverItemOf = (item: MeasuredFlexItem, direction: CanonicalFlexLayout['direction']) => {
  const margins = mainMarginsOf(item.margin, direction);
  return {
    key: item.authored.key,
    sourceIndex: item.sourceIndex,
    flexBaseSlot: item.flexBaseSlot,
    min: item.effectiveMin,
    ...(item.effectiveMax === undefined ? {} : { max: item.effectiveMax }),
    grow: item.authored.grow,
    shrink: item.authored.shrink,
    marginStart: margins.start,
    marginEnd: margins.end,
  };
};

/** 计算若干 outer main contribution 与固定 gaps 的稳定总和 */
const totalOuterMainContribution = (
  contributions: ReadonlyArray<number>,
  gap: number,
  paddingStart: number,
  paddingEnd: number,
): number =>
  compensatedLayoutSum([paddingStart, paddingEnd, ...contributions, gap * Math.max(0, contributions.length - 1)]);

/** 为一条已 placement 的 row line 选择稳定 outgoing baseline */
const outgoingLineGuide = (
  name: 'first-baseline' | 'last-baseline',
  line: FlexLineState,
  placedBySource: ReadonlyArray<PlacedFlexItem | undefined>,
): number => {
  const traversal =
    name === BuiltinLayoutAlignmentGuideName.FirstBaseline ? line.itemIndexes : [...line.itemIndexes].reverse();
  const participants = traversal
    .map(index => placedBySource[index])
    .filter((placed): placed is PlacedFlexItem => placed !== undefined && placed.alignment === name);
  if (participants.length > 0) {
    const candidates = [...participants]
      .sort((first, second) => first.sourceIndex - second.sourceIndex)
      .map(placed => ({ placed, ...placedGuideCoordinate(placed, name) }));
    const canonical = candidates.find(candidate => candidate.real) ?? candidates[0];

    for (const candidate of candidates) {
      if (
        Math.abs(candidate.coordinate - canonical.coordinate) >
        layoutEpsilon(candidate.coordinate, canonical.coordinate)
      ) {
        throw new RetikzLayoutError({
          code: RetikzLayoutErrorCode.PipelineInvariant,
          message: `FlexLayout ${name} participants did not resolve to one aligned coordinate`,
          details: { layout: 'flex', name, phase: 'alignment' },
        });
      }
    }

    return canonical.coordinate;
  }

  const placedTraversal = traversal
    .map(index => placedBySource[index])
    .filter((placed): placed is PlacedFlexItem => placed !== undefined);
  const real = placedTraversal.map(placed => placedGuideCoordinate(placed, name)).find(candidate => candidate.real);
  if (real !== undefined) return real.coordinate;

  const fallback = placedTraversal[0];

  return placedGuideCoordinate(fallback, name).coordinate;
};

/** 编译 Layout FlexLayout 的完整 probe、求解、placement 与 replay 流程 */
export function compileFlexLayout(
  sourceLayout: IRFlexLayout,
  context: CompositeCompileContext & { evaluation: Readonly<{ kind: 'layout' }> },
): CompositeCompileResult<FlexLayoutArtifact>;
/** 根据统一求值需求返回完整布局或指定轴贡献 */
export function compileFlexLayout(
  sourceLayout: IRFlexLayout,
  context: CompositeCompileContext,
): CompositeEvaluationResult<FlexLayoutArtifact>;
export function compileFlexLayout(
  sourceLayout: IRFlexLayout,
  context: CompositeCompileContext,
): CompositeEvaluationResult<FlexLayoutArtifact> {
  const node = resolveFlexLayout(sourceLayout);
  const knownContribution = resolveKnownLayoutContribution(context, node.size);
  if (knownContribution !== undefined) return knownContribution;
  const axes = axesOf(node.direction);
  const padding = node.padding;
  const proposalByAxis = context.proposal;
  const mainProposal = proposalByAxis[axes.main];
  const crossProposal = proposalByAxis[axes.cross];
  const finiteCrossLimit = finiteCrossLimitOf(node, axes.cross, crossProposal, padding);
  const definiteCrossSize = definiteCrossSizeOf(node, axes.cross, crossProposal, finiteCrossLimit);

  const measured = createEffectiveLayoutItems(node.children).map((authored, sourceIndex): MeasuredFlexItem => {
    const margin = authored.margin;
    const crossMargins = crossMarginsOf(margin, axes.cross);
    const alignment = authored.alignSelf ?? node.alignItems;
    const stretchedCrossSize =
      alignment === LayoutAlignment.Stretch && definiteCrossSize !== undefined
        ? Math.max(0, definiteCrossSize - crossMargins.start - crossMargins.end)
        : undefined;
    const crossBasis = basisCrossProposal(finiteCrossLimit, stretchedCrossSize);
    const childMinimum =
      authored.min ??
      measureLayoutAxis(
        context,
        sourceIndex,
        physicalProposal(axes.main, intrinsicProposal('minimum'), crossBasis),
        axes.main,
      );
    const flexBaseSlot =
      authored.basis === 'content'
        ? measureLayoutAxis(
            context,
            sourceIndex,
            physicalProposal(axes.main, intrinsicProposal('natural'), crossBasis),
            axes.main,
          )
        : authored.basis;
    const effectiveMax = authored.max;
    const effectiveMin =
      authored.min ?? (effectiveMax !== undefined && childMinimum > effectiveMax ? effectiveMax : childMinimum);

    return {
      authored,
      sourceIndex,
      margin,
      flexBaseSlot,
      effectiveMin,
      ...(effectiveMax === undefined ? {} : { effectiveMax }),
    };
  });

  const mainItems = measured.map(item => mainSolverItemOf(item, node.direction));
  const mainGap = axes.main === 'x' ? node.gap.column : node.gap.row;
  const crossGap = axes.cross === 'x' ? node.gap.column : node.gap.row;
  const mainPadding =
    axes.main === 'x' ? { start: padding.left, end: padding.right } : { start: padding.top, end: padding.bottom };
  const crossPadding =
    axes.cross === 'x' ? { start: padding.left, end: padding.right } : { start: padding.top, end: padding.bottom };

  const minimumOuter = measured.map((item, index) => {
    const margins = mainMarginsOf(item.margin, node.direction);
    return compensatedLayoutSum([margins.start, mainItems[index].min, margins.end]);
  });
  const naturalOuter = measured.map((item, index) => {
    const margins = mainMarginsOf(item.margin, node.direction);
    const itemSpec = mainItems[index];
    const slot =
      itemSpec.max === undefined
        ? Math.max(itemSpec.flexBaseSlot, itemSpec.min)
        : Math.min(Math.max(itemSpec.flexBaseSlot, itemSpec.min), itemSpec.max);

    return compensatedLayoutSum([margins.start, slot, margins.end]);
  });

  const mainMinimumContent =
    node.wrap === FlexLayoutWrap.NoWrap
      ? totalOuterMainContribution(minimumOuter, mainGap, mainPadding.start, mainPadding.end)
      : compensatedLayoutSum([
          mainPadding.start,
          mainPadding.end,
          minimumOuter.length === 0 ? 0 : Math.max(...minimumOuter),
        ]);
  const mainNaturalContent = totalOuterMainContribution(naturalOuter, mainGap, mainPadding.start, mainPadding.end);
  const mainAllocation = resolveLayoutAxisSize({
    axis: axes.main,
    policy: node.size[axes.main],
    proposal: mainProposal,
    minimumContribution: mainMinimumContent,
    naturalContribution: mainNaturalContent,
  }).allocationSize;

  if (context.evaluation.kind === 'contribution' && context.evaluation.axis === axes.main)
    return {
      kind: 'contribution',
      contribution: axes.main === 'x' ? { axis: 'x', width: mainAllocation } : { axis: 'y', height: mainAllocation },
    };

  const preliminaryAllocation: LayoutRect =
    axes.main === 'x'
      ? { x: 0, y: 0, width: mainAllocation, height: 0 }
      : { x: 0, y: 0, width: 0, height: mainAllocation };
  const preliminaryContent = contentRectOf(preliminaryAllocation, padding);
  const mainContent = rectAxis(preliminaryContent, axes.main);
  const mainSizePolicy = node.size[axes.main];
  const hasFiniteWrapSpace =
    mainSizePolicy.kind !== LayoutAxisSizeKind.Content ||
    mainProposal.kind === LayoutAxisProposalKind.Exact ||
    (mainProposal.kind === LayoutAxisProposalKind.Range && mainProposal.max !== undefined) ||
    (mainProposal.kind === LayoutAxisProposalKind.Intrinsic && mainProposal.mode === LayoutIntrinsicMode.Minimum) ||
    ('max' in mainSizePolicy && mainSizePolicy.max !== undefined);

  const lineIndexes = formFlexLines(mainItems, {
    wrap: node.wrap,
    ...(hasFiniteWrapSpace ? { availableMainSize: mainContent.size } : {}),
    gap: mainGap,
  });
  const lineStates: Array<FlexLineState> = lineIndexes.map(itemIndexes => {
    const items = itemIndexes.map(index => mainItems[index]);
    const distribution = resolveFlexLineMainSizes(items, mainContent.size, mainGap);

    return {
      itemIndexes,
      mainSlots: distribution.values,
      mainRemaining: distribution.remaining,
      initialCrossSize: 0,
      finalCrossSize: 0,
      crossStart: 0,
    };
  });

  const mainSlotBySource: Array<number> = Array.from({ length: measured.length }, () => 0);
  lineStates.forEach(line =>
    line.itemIndexes.forEach((sourceIndex, index) => (mainSlotBySource[sourceIndex] = line.mainSlots[index])),
  );

  const crossProposalFor = (sourceIndex: number): LayoutProposal =>
    physicalProposal(
      axes.main,
      exactProposal(mainSlotBySource[sourceIndex]),
      finiteCrossLimit === undefined
        ? intrinsicProposal('natural')
        : { kind: LayoutAxisProposalKind.Range, min: 0, max: finiteCrossLimit },
    );
  const crossResults = measured.map((item, sourceIndex) => {
    const alignment = item.authored.alignSelf ?? node.alignItems;
    if (alignment === LayoutAlignment.FirstBaseline || alignment === LayoutAlignment.LastBaseline) {
      const full = requiredProbe(context, item.sourceIndex, crossProposalFor(sourceIndex));
      return { size: slotSizeOn(full, axes.cross), full };
    }
    return {
      size: measureLayoutAxis(context, item.sourceIndex, crossProposalFor(sourceIndex), axes.cross),
      full: undefined,
    };
  });

  lineStates.forEach(line => {
    const metrics = resolveFlexLineCrossMetrics(
      line.itemIndexes.map(index => {
        const item = measured[index];
        const result = crossResults[index];
        const margins = crossMarginsOf(item.margin, axes.cross);
        const alignment = item.authored.alignSelf ?? node.alignItems;

        return {
          slotSize: result.size,
          marginStart: margins.start,
          marginEnd: margins.end,
          alignment,
          firstBaselineOffset:
            result.full === undefined
              ? undefined
              : structuralGuideOffset(result.full, axes.cross, BuiltinLayoutAlignmentGuideName.FirstBaseline).offset,
          lastBaselineOffset:
            result.full === undefined
              ? undefined
              : structuralGuideOffset(result.full, axes.cross, BuiltinLayoutAlignmentGuideName.LastBaseline).offset,
        };
      }),
    );
    line.initialCrossSize = metrics.size;
    line.finalCrossSize = metrics.size;
    line.firstTarget = metrics.firstTarget;
    line.lastTarget = metrics.lastTarget;
  });

  const initialLineCrossTotal = compensatedLayoutSum([
    ...lineStates.map(line => line.initialCrossSize),
    crossGap * Math.max(0, lineStates.length - 1),
  ]);
  const crossContribution = compensatedLayoutSum([crossPadding.start, initialLineCrossTotal, crossPadding.end]);
  const crossAllocation = resolveLayoutAxisSize({
    axis: axes.cross,
    policy: node.size[axes.cross],
    proposal: crossProposal,
    minimumContribution: crossContribution,
    naturalContribution: crossContribution,
  }).allocationSize;

  if (context.evaluation.kind === 'contribution')
    return createLayoutContributionResult(
      context,
      axes.main === 'x' ? mainAllocation : crossAllocation,
      axes.main === 'y' ? mainAllocation : crossAllocation,
    );

  const allocation: LayoutRect =
    axes.main === 'x'
      ? { x: 0, y: 0, width: mainAllocation, height: crossAllocation }
      : { x: 0, y: 0, width: crossAllocation, height: mainAllocation };
  const content = contentRectOf(allocation, padding);
  const crossContent = rectAxis(content, axes.cross);
  if (lineStates.length === 1) {
    lineStates[0].finalCrossSize = crossContent.size;
  }

  const crossRemaining = crossContent.size - initialLineCrossTotal;
  const lineDistribution =
    lineStates.length > 1
      ? resolveFlexLineDistribution(node.alignContent, crossRemaining, lineStates.length)
      : { leading: 0, between: 0, stretch: 0 };
  if (lineStates.length > 1 && lineDistribution.stretch !== 0) {
    lineStates.forEach(line => (line.finalCrossSize += lineDistribution.stretch));
  }

  lineStates.forEach(line => {
    if (line.lastTarget !== undefined) {
      line.lastTarget += line.finalCrossSize - line.initialCrossSize;
    }
  });
  const crossReverse = node.wrap === FlexLayoutWrap.WrapReverse;
  let crossCursor = crossReverse
    ? crossContent.start + crossContent.size - lineDistribution.leading
    : crossContent.start + lineDistribution.leading;

  for (const line of lineStates) {
    if (crossReverse) {
      crossCursor -= line.finalCrossSize;
      line.crossStart = crossCursor;
      crossCursor -= crossGap + lineDistribution.between;
    } else {
      line.crossStart = crossCursor;
      crossCursor += line.finalCrossSize + crossGap + lineDistribution.between;
    }
  }

  const placedBySource = placeFlexItems({
    context,
    node,
    measured,
    lineStates,
    axes,
    mainContent,
    mainGap,
    crossResults,
    crossProposalFor,
  });

  const outputChildren = placedBySource.map(placed => {
    if (placed === undefined) {
      throw new RetikzLayoutError({
        code: RetikzLayoutErrorCode.PipelineInvariant,
        message: 'FlexLayout failed to place an authored item',
        details: { layout: 'flex', phase: 'placement' },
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

  let alignmentGuides: ReadonlyArray<LayoutAlignmentGuide> | undefined;
  if (axes.main === 'x' && lineStates.length > 0) {
    const physicalLines = [...lineStates].sort((first, second) => first.crossStart - second.crossStart);
    const first = physicalLines[0];
    const last = physicalLines.at(-1)!;
    alignmentGuides = Object.freeze([
      Object.freeze({
        name: BuiltinLayoutAlignmentGuideName.FirstBaseline,
        dimension: LayoutAlignmentGuideDimension.Y,
        position: outgoingLineGuide(BuiltinLayoutAlignmentGuideName.FirstBaseline, first, placedBySource),
      }),
      Object.freeze({
        name: BuiltinLayoutAlignmentGuideName.LastBaseline,
        dimension: LayoutAlignmentGuideDimension.Y,
        position: outgoingLineGuide(BuiltinLayoutAlignmentGuideName.LastBaseline, last, placedBySource),
      }),
    ]);
  }

  return {
    children: [scope],
    allocationBounds: allocation,
    ...(alignmentGuides === undefined ? {} : { alignmentGuides }),
    artifact: createFlexLayoutArtifact({
      placedBySource,
      allocation,
      content,
      node,
      measured,
      axes,
      lineStates,
      mainContent,
      crossContent,
      mainGap,
      crossGap,
    }),
  };
}
