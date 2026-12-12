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

import type { LayoutRect } from '../_layout';
import {
  LayoutAlignment,
  LayoutAlignmentWithBaseline,
  LayoutAxisSizeKind,
  boundedAxisProposal,
  compensatedLayoutSum,
  contentRectOf,
  createEffectiveLayoutItems,
  createLayoutContributionResult,
  exactAxisProposal,
  finiteAxisContentLimitOf,
  intrinsicAxisProposal,
  measureLayoutAxis,
  rectAxis,
  replayPlacedChildren,
  createLayoutScope,
  requiredSourceChildProbe,
  resolveKnownLayoutContribution,
  resolveLayoutAxisSize,
  resolveOutgoingPlacedGuide,
  structuralGuideOffsetOf,
} from '../_layout';
import { createFlexLayoutArtifact } from './artifact';
import {
  formFlexLines,
  resolveFlexLineCrossMetrics,
  resolveFlexLineDistribution,
  resolveFlexLineMainProfile,
  resolveFlexLineMainSizes,
} from './engine';
import type { FlexAxes, FlexLineState, MeasuredFlexItem, PlacedFlexItem } from './layout-state';
import { crossMarginsOf, mainMarginsOf, physicalProposal, slotSizeOn } from './measurement';
import { placeFlexItems } from './placement';
import { resolveFlexLayout } from './resolve';
import { FlexLayoutDirection, FlexLayoutWrap } from './schema';
import type { FlexLayoutArtifact, IRFlexLayout } from './schema';

/**
 * 为已完成定位的水平 Flex 行解析向外暴露的首基线或末基线位置
 * @param name 需要解析的内建基线对齐参考线名称
 * @param line 目标水平行的状态信息
 * @param placedBySource 按原始输入索引排列的已定位子项列表
 * @returns 该行在容器坐标系中对外暴露的基线纵坐标
 */
const outgoingLineGuide = (
  name: BuiltinLayoutAlignmentGuideName,
  line: FlexLineState,
  placedBySource: ReadonlyArray<PlacedFlexItem>,
): number => {
  const indexes =
    name === BuiltinLayoutAlignmentGuideName.FirstBaseline ? line.itemIndexes : [...line.itemIndexes].reverse();
  const traversal = indexes.map(index => placedBySource[index]);

  return resolveOutgoingPlacedGuide(traversal, name, 'flex');
};

/**
 * 编译 Flex 布局容器，依次完成子项测量、换行分行、主轴与交叉轴尺寸求解、子项定位及结果重放
 * @param sourceLayout 待编译的 Flex 布局源 IR 配置
 * @param context 处于完整布局求值模式下的复合组件编译上下文
 * @returns 包含裁剪作用域、容器分配边界、水平行对外基线及 `FlexLayoutArtifact` 的完整编译结果
 */
export function compileFlexLayout(
  sourceLayout: IRFlexLayout,
  context: CompositeCompileContext & { evaluation: Readonly<{ kind: 'layout' }> },
): CompositeCompileResult<FlexLayoutArtifact>;
/**
 * 按当前编译上下文的求值模式编译 Flex 布局，返回完整布局结果或指定坐标轴的尺寸贡献
 * @param sourceLayout 待编译的 Flex 布局源 IR 配置
 * @param context 复合组件编译上下文，决定执行完整布局还是单轴尺寸贡献查询
 * @returns 完整布局模式返回 `CompositeCompileResult<FlexLayoutArtifact>`，贡献查询模式返回对应坐标轴的尺寸贡献
 */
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
  const axes: FlexAxes =
    node.direction === FlexLayoutDirection.Row || node.direction === FlexLayoutDirection.RowReverse
      ? { main: 'x', cross: 'y' }
      : { main: 'y', cross: 'x' };
  const padding = node.padding;
  const proposalByAxis = context.proposal;
  const mainProposal = proposalByAxis[axes.main];
  const crossProposal = proposalByAxis[axes.cross];
  const finiteCrossLimit = finiteAxisContentLimitOf(node.size, axes.cross, crossProposal, padding);
  const crossPolicy = node.size[axes.cross];
  const definiteCrossSize =
    finiteCrossLimit !== undefined &&
    (crossPolicy.kind === LayoutAxisSizeKind.Fixed ||
      crossPolicy.kind === LayoutAxisSizeKind.Fill ||
      crossProposal.kind === LayoutAxisProposalKind.Exact ||
      (crossProposal.kind === LayoutAxisProposalKind.Range && crossProposal.max === crossProposal.min))
      ? finiteCrossLimit
      : undefined;

  const measured = createEffectiveLayoutItems(node.children).map((authored, sourceIndex): MeasuredFlexItem => {
    const crossMargins = crossMarginsOf(authored.margin, axes.cross);
    const alignment = authored.alignSelf ?? node.alignItems;
    const stretchedCrossSize =
      alignment === LayoutAlignment.Stretch && definiteCrossSize !== undefined
        ? Math.max(0, definiteCrossSize - crossMargins.start - crossMargins.end)
        : undefined;
    const crossBasis =
      stretchedCrossSize !== undefined
        ? exactAxisProposal(stretchedCrossSize)
        : finiteCrossLimit === undefined
          ? intrinsicAxisProposal(LayoutIntrinsicMode.Natural)
          : boundedAxisProposal(finiteCrossLimit);
    const childMinimum =
      authored.min ??
      measureLayoutAxis(
        context,
        sourceIndex,
        physicalProposal(axes.main, intrinsicAxisProposal(LayoutIntrinsicMode.Minimum), crossBasis),
        axes.main,
      );
    const flexBaseSlot =
      authored.basis === 'content'
        ? measureLayoutAxis(
            context,
            sourceIndex,
            physicalProposal(axes.main, intrinsicAxisProposal(LayoutIntrinsicMode.Natural), crossBasis),
            axes.main,
          )
        : authored.basis;
    const effectiveMin =
      authored.min ?? (authored.max !== undefined && childMinimum > authored.max ? authored.max : childMinimum);

    return {
      authored,
      sourceIndex,
      flexBaseSlot,
      effectiveMin,
    };
  });

  const mainItems = measured.map(item => {
    const margins = mainMarginsOf(item.authored.margin, node.direction);
    return {
      key: item.authored.key,
      sourceIndex: item.sourceIndex,
      flexBaseSlot: item.flexBaseSlot,
      min: item.effectiveMin,
      ...(item.authored.max === undefined ? {} : { max: item.authored.max }),
      grow: item.authored.grow,
      shrink: item.authored.shrink,
      marginStart: margins.start,
      marginEnd: margins.end,
    };
  });
  const mainGap = axes.main === 'x' ? node.gap.column : node.gap.row;
  const crossGap = axes.cross === 'x' ? node.gap.column : node.gap.row;
  const mainPadding =
    axes.main === 'x' ? { start: padding.left, end: padding.right } : { start: padding.top, end: padding.bottom };
  const crossPadding =
    axes.cross === 'x' ? { start: padding.left, end: padding.right } : { start: padding.top, end: padding.bottom };

  const allIndexes = mainItems.map((_, index) => index);
  const unwrappedProfile = resolveFlexLineMainProfile(mainItems, allIndexes, mainGap);
  const mainMinimumContent =
    node.wrap === FlexLayoutWrap.NoWrap
      ? compensatedLayoutSum([mainPadding.start, unwrappedProfile.minimum, mainPadding.end])
      : compensatedLayoutSum([
          mainPadding.start,
          mainPadding.end,
          mainItems.length === 0
            ? 0
            : Math.max(...mainItems.map(item => compensatedLayoutSum([item.marginStart, item.min, item.marginEnd]))),
        ]);
  const mainNaturalContent = compensatedLayoutSum([mainPadding.start, unwrappedProfile.natural, mainPadding.end]);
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
      exactAxisProposal(mainSlotBySource[sourceIndex]),
      finiteCrossLimit === undefined
        ? intrinsicAxisProposal(LayoutIntrinsicMode.Natural)
        : boundedAxisProposal(finiteCrossLimit),
    );
  const crossResults = measured.map((item, sourceIndex) => {
    const alignment = item.authored.alignSelf ?? node.alignItems;
    if (
      alignment === LayoutAlignmentWithBaseline.FirstBaseline ||
      alignment === LayoutAlignmentWithBaseline.LastBaseline
    ) {
      const full = requiredSourceChildProbe(context, item.sourceIndex, crossProposalFor(sourceIndex));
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
        const margins = crossMarginsOf(item.authored.margin, axes.cross);
        const alignment = item.authored.alignSelf ?? node.alignItems;

        return {
          slotSize: result.size,
          marginStart: margins.start,
          marginEnd: margins.end,
          alignment,
          firstBaselineOffset:
            result.full === undefined
              ? undefined
              : structuralGuideOffsetOf(result.full, axes.cross, BuiltinLayoutAlignmentGuideName.FirstBaseline).offset,
          lastBaselineOffset:
            result.full === undefined
              ? undefined
              : structuralGuideOffsetOf(result.full, axes.cross, BuiltinLayoutAlignmentGuideName.LastBaseline).offset,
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

  const outputChildren = replayPlacedChildren(context, placedBySource);

  const physicalLines = [...lineStates].sort((first, second) => first.crossStart - second.crossStart);
  let alignmentGuides: Array<LayoutAlignmentGuide> | undefined;
  if (axes.main === 'x' && physicalLines.length > 0) {
    const first = physicalLines[0];
    const last = physicalLines[physicalLines.length - 1];
    alignmentGuides = [
      {
        name: BuiltinLayoutAlignmentGuideName.FirstBaseline,
        dimension: LayoutAlignmentGuideDimension.Y,
        position: outgoingLineGuide(BuiltinLayoutAlignmentGuideName.FirstBaseline, first, placedBySource),
      },
      {
        name: BuiltinLayoutAlignmentGuideName.LastBaseline,
        dimension: LayoutAlignmentGuideDimension.Y,
        position: outgoingLineGuide(BuiltinLayoutAlignmentGuideName.LastBaseline, last, placedBySource),
      },
    ];
  }

  const artifact = createFlexLayoutArtifact({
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
  });
  const scope = createLayoutScope(context, outputChildren, allocation, node.overflow, artifact);
  return {
    children: [scope],
    allocationBounds: allocation,
    ...(alignmentGuides === undefined ? {} : { alignmentGuides }),
    artifact,
  };
}
