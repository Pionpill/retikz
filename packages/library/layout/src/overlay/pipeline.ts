import type {
  CompositeCompileContext,
  CompositeCompileResult,
  CompositeEvaluationResult,
  LayoutAlignmentGuide,
  LayoutAxisProposal,
  LayoutChildResult,
} from '@retikz/core';
import { BuiltinLayoutAlignmentGuideName, LayoutAlignmentGuideDimension, LayoutIntrinsicMode } from '@retikz/core';

import type { LayoutRect } from '../shared';
import {
  LayoutAlignment,
  LayoutOverflow,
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
  layoutClipOf,
  measureLayoutAxis,
  placedGuideCoordinate,
  requiredSourceChildProbe,
  resolveKnownLayoutAxisSize,
  resolveKnownLayoutContribution,
  resolveLayoutAxisSize,
  structuralGuideOffsetOf,
} from '../shared';
import { createOverlayLayoutArtifact } from './artifact';
import { LayoutSizeParticipation, OverlayPlacementKind } from './constants';
import type { PlacedOverlayItem } from './layout-state';
import { resolveOverlayLayout } from './resolve';
import type { OverlayHeightProfileItem, OverlayWidthProfileItem } from './solve';
import { placeOverlayItem, resolveOverlayHeight, resolveOverlayWidth, sortOverlayPaintOrder } from './solve';
import type { IROverlayLayout, OverlayLayoutArtifact } from './types';

type MeasuredOverlayItem = Pick<PlacedOverlayItem, 'authored' | 'sourceIndex'>;

type OverlayWidthResult = { slotSize: { width: number } };
type OverlayYResult = LayoutChildResult | { slotSize: { height: number } };

/** 同一 profile 的水平测量阶段，不访问垂直贡献 */
const probeOverlayWidth = (
  context: CompositeCompileContext,
  item: MeasuredOverlayItem,
  mode: LayoutIntrinsicMode,
  finiteYLimit: number | undefined,
): OverlayWidthResult => {
  const placement = item.authored.placement;
  const xProposal =
    placement.kind === OverlayPlacementKind.Positioned && placement.width !== undefined
      ? exactAxisProposal(placement.width)
      : intrinsicAxisProposal(mode);
  const yBasis =
    placement.kind === OverlayPlacementKind.Positioned
      ? placement.height === undefined
        ? intrinsicAxisProposal(LayoutIntrinsicMode.Natural)
        : exactAxisProposal(placement.height)
      : finiteYLimit === undefined
        ? intrinsicAxisProposal(LayoutIntrinsicMode.Natural)
        : boundedAxisProposal(Math.max(0, finiteYLimit - item.authored.margin.top - item.authored.margin.bottom));
  return {
    slotSize: { width: measureLayoutAxis(context, item.sourceIndex, { x: xProposal, y: yBasis }, 'x') },
  };
};

/** 计算包含 padding 的单轴 container contribution */
const containerContribution = (content: number, start: number, end: number): number =>
  compensatedLayoutSum([start, content, end]);

/** 选择 Overlay 对父级暴露的稳定 baseline guide */
const outgoingOverlayGuide = (
  name: BuiltinLayoutAlignmentGuideName,
  placed: ReadonlyArray<PlacedOverlayItem>,
  baselineTarget: number | undefined,
): number => {
  if (baselineTarget !== undefined) return baselineTarget;

  const ordered = [...placed].sort((first, second) => first.sourceIndex - second.sourceIndex);
  const traversal = name === BuiltinLayoutAlignmentGuideName.FirstBaseline ? ordered : [...ordered].reverse();
  const real = traversal.map(item => placedGuideCoordinate(item, name)).find(candidate => candidate.real);
  if (real !== undefined) return real.coordinate;

  return placedGuideCoordinate(traversal[0], name).coordinate;
};

/** 编译 Layout OverlayLayout 的双 profile probe、placement、stacking 与 replay 流程 */
export function compileOverlayLayout(
  sourceLayout: IROverlayLayout,
  context: CompositeCompileContext & { evaluation: Readonly<{ kind: 'layout' }> },
): CompositeCompileResult<OverlayLayoutArtifact>;
/** 根据统一求值需求返回完整布局或指定轴贡献 */
export function compileOverlayLayout(
  sourceLayout: IROverlayLayout,
  context: CompositeCompileContext,
): CompositeEvaluationResult<OverlayLayoutArtifact>;
export function compileOverlayLayout(
  sourceLayout: IROverlayLayout,
  context: CompositeCompileContext,
): CompositeEvaluationResult<OverlayLayoutArtifact> {
  const node = resolveOverlayLayout(sourceLayout);
  const knownContribution = resolveKnownLayoutContribution(context, node.size);
  if (knownContribution !== undefined) return knownContribution;
  const padding = node.padding;
  const finiteXLimit = finiteAxisContentLimitOf(node.size, 'x', context.proposal.x, padding);
  const finiteYLimit = finiteAxisContentLimitOf(node.size, 'y', context.proposal.y, padding);
  const measured: Array<MeasuredOverlayItem> = createEffectiveLayoutItems(node.children).map(
    (authored, sourceIndex) => ({ authored, sourceIndex }),
  );
  const includedMeasured = measured.filter(item => item.authored.sizeParticipation === LayoutSizeParticipation.Include);

  const widthCache = new Map<string, OverlayWidthResult>();
  const yCache = new Map<string, OverlayYResult>();

  const getOverlayWidth = (item: MeasuredOverlayItem, mode: LayoutIntrinsicMode): OverlayWidthResult => {
    const cacheKey = `${item.sourceIndex}:${mode}`;
    const cached = widthCache.get(cacheKey);
    if (cached !== undefined) return cached;

    const probed = probeOverlayWidth(context, item, mode, finiteYLimit);
    widthCache.set(cacheKey, probed);
    return probed;
  };

  const getOverlayY = (item: MeasuredOverlayItem, mode: LayoutIntrinsicMode): OverlayYResult => {
    const cacheKey = `${item.sourceIndex}:${mode}`;
    const cached = yCache.get(cacheKey);
    if (cached !== undefined) return cached;

    const placement = item.authored.placement;
    let contextualX: LayoutAxisProposal;
    if (placement.kind === OverlayPlacementKind.Positioned || finiteXLimit === undefined) {
      contextualX = exactAxisProposal(getOverlayWidth(item, mode).slotSize.width);
    } else {
      const available = Math.max(0, finiteXLimit - item.authored.margin.left - item.authored.margin.right);
      const justify = item.authored.justifySelf ?? node.justifyItems;
      contextualX = justify === LayoutAlignment.Stretch ? exactAxisProposal(available) : boundedAxisProposal(available);
    }

    const yProposal =
      placement.kind === OverlayPlacementKind.Positioned && placement.height !== undefined
        ? exactAxisProposal(placement.height)
        : intrinsicAxisProposal(mode);
    const alignment = item.authored.alignSelf ?? node.alignItems;
    const probed: OverlayYResult =
      alignment === LayoutAlignment.FirstBaseline || alignment === LayoutAlignment.LastBaseline
        ? requiredSourceChildProbe(context, item.sourceIndex, { x: contextualX, y: yProposal })
        : { slotSize: { height: measureLayoutAxis(context, item.sourceIndex, { x: contextualX, y: yProposal }, 'y') } };
    yCache.set(cacheKey, probed);
    return probed;
  };

  const widthOf = (mode: LayoutIntrinsicMode) =>
    resolveOverlayWidth(
      includedMeasured.map((item): OverlayWidthProfileItem => ({
        placement: item.authored.placement,
        margin: item.authored.margin,
        offset: item.authored.offset,
        sizeParticipation: item.authored.sizeParticipation,
        xResult: getOverlayWidth(item, mode),
      })),
    );
  const profileOf = (mode: LayoutIntrinsicMode) =>
    resolveOverlayHeight(
      includedMeasured.map((item): OverlayHeightProfileItem => {
        const alignment = item.authored.alignSelf ?? node.alignItems;
        const base = {
          placement: item.authored.placement,
          margin: item.authored.margin,
          offset: item.authored.offset,
          sizeParticipation: item.authored.sizeParticipation,
        };
        if (alignment === LayoutAlignment.FirstBaseline || alignment === LayoutAlignment.LastBaseline) {
          return {
            ...base,
            alignment,
            yResult: getOverlayY(item, mode) as LayoutChildResult,
          };
        }

        return {
          ...base,
          alignment,
          yResult: getOverlayY(item, mode),
        };
      }),
    );
  const width =
    resolveKnownLayoutAxisSize({ axis: 'x', policy: node.size.x, proposal: context.proposal.x }) ??
    resolveLayoutAxisSize({
      axis: 'x',
      policy: node.size.x,
      proposal: context.proposal.x,
      minimumContribution: containerContribution(widthOf(LayoutIntrinsicMode.Minimum), padding.left, padding.right),
      naturalContribution: containerContribution(widthOf(LayoutIntrinsicMode.Natural), padding.left, padding.right),
    }).allocationSize;
  if (context.evaluation.kind === 'contribution' && context.evaluation.axis === 'x')
    return { kind: 'contribution', contribution: { axis: 'x', width } };
  const height =
    resolveKnownLayoutAxisSize({ axis: 'y', policy: node.size.y, proposal: context.proposal.y }) ??
    resolveLayoutAxisSize({
      axis: 'y',
      policy: node.size.y,
      proposal: context.proposal.y,
      minimumContribution: containerContribution(
        profileOf(LayoutIntrinsicMode.Minimum).height,
        padding.top,
        padding.bottom,
      ),
      naturalContribution: containerContribution(
        profileOf(LayoutIntrinsicMode.Natural).height,
        padding.top,
        padding.bottom,
      ),
    }).allocationSize;
  if (context.evaluation.kind === 'contribution') return createLayoutContributionResult(context, width, height);

  const allocation: LayoutRect = { x: 0, y: 0, width, height };
  const content = contentRectOf(allocation, padding);

  const finalResults = measured.map(item => {
    const placement = item.authored.placement;
    if (placement.kind === OverlayPlacementKind.Positioned) {
      const targetWidth = placement.width ?? getOverlayWidth(item, LayoutIntrinsicMode.Natural).slotSize.width;
      const targetHeight = placement.height ?? getOverlayY(item, LayoutIntrinsicMode.Natural).slotSize.height;
      return requiredSourceChildProbe(context, item.sourceIndex, {
        x: exactAxisProposal(targetWidth),
        y: exactAxisProposal(targetHeight),
      });
    }

    const availableWidth = Math.max(0, content.width - item.authored.margin.left - item.authored.margin.right);
    const availableHeight = Math.max(0, content.height - item.authored.margin.top - item.authored.margin.bottom);
    const justify = item.authored.justifySelf ?? node.justifyItems;
    const align = item.authored.alignSelf ?? node.alignItems;

    return requiredSourceChildProbe(context, item.sourceIndex, {
      x: justify === LayoutAlignment.Stretch ? exactAxisProposal(availableWidth) : boundedAxisProposal(availableWidth),
      y: align === LayoutAlignment.Stretch ? exactAxisProposal(availableHeight) : boundedAxisProposal(availableHeight),
    });
  });

  const baselineTargetOf = (name: BuiltinLayoutAlignmentGuideName): number | undefined => {
    const participants = measured.filter(
      item =>
        item.authored.placement.kind === OverlayPlacementKind.Aligned &&
        item.authored.sizeParticipation === LayoutSizeParticipation.Include &&
        (item.authored.alignSelf ?? node.alignItems) === name,
    );
    if (participants.length === 0) return undefined;
    if (name === BuiltinLayoutAlignmentGuideName.FirstBaseline) {
      const ascent = Math.max(
        ...participants.map(
          item =>
            item.authored.margin.top +
            structuralGuideOffsetOf(finalResults[item.sourceIndex], LayoutAlignmentGuideDimension.Y, name).offset,
        ),
      );
      return content.y + ascent;
    }

    const descent = Math.max(
      ...participants.map(item => {
        const result = finalResults[item.sourceIndex];
        return (
          item.authored.margin.bottom +
          result.slotSize.height -
          structuralGuideOffsetOf(result, LayoutAlignmentGuideDimension.Y, name).offset
        );
      }),
    );

    return content.y + content.height - descent;
  };

  const firstTarget = baselineTargetOf(BuiltinLayoutAlignmentGuideName.FirstBaseline);
  const lastTarget = baselineTargetOf(BuiltinLayoutAlignmentGuideName.LastBaseline);

  const placedBySource: Array<PlacedOverlayItem> = measured.map((item, sourceIndex) => {
    const authored = item.authored;
    const result = finalResults[sourceIndex];
    const justify = authored.justifySelf ?? node.justifyItems;
    const alignment = authored.alignSelf ?? node.alignItems;

    const geometry = placeOverlayItem({
      placement: authored.placement,
      content,
      margin: authored.margin,
      offset: authored.offset,
      justify,
      align: alignment,
      result,
    });

    let resolvedSlot =
      authored.placement.kind === OverlayPlacementKind.Positioned
        ? geometry.slot
        : alignResolvedLayoutSlot(geometry.slot, result, justify, alignment);
    let y = geometry.translation.y;
    if (authored.placement.kind === OverlayPlacementKind.Aligned && alignment === LayoutAlignment.FirstBaseline) {
      const target = firstTarget ?? content.y;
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
    } else if (authored.placement.kind === OverlayPlacementKind.Aligned && alignment === LayoutAlignment.LastBaseline) {
      const target = lastTarget ?? content.y + content.height;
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
    }

    return {
      authored,
      sourceIndex,
      slotBounds: resolvedSlot,
      alignment,
      result,
      translation: { x: geometry.translation.x, y },
    };
  });

  const paintOrder = sortOverlayPaintOrder(
    placedBySource.map(item => ({
      sourceIndex: item.sourceIndex,
      zIndex: item.authored.zIndex,
    })),
  );
  const outputChildren = paintOrder.map(sourceIndex => {
    const placed = placedBySource[sourceIndex];
    const replay = context.replay(placed.result, {
      transforms: [{ kind: 'translate', x: placed.translation.x, y: placed.translation.y }],
    });

    return context.createScope({ zIndex: placed.authored.zIndex }, [replay]);
  });
  const scope = context.createScope(
    node.overflow === LayoutOverflow.Clip ? { clip: layoutClipOf(allocation) } : {},
    outputChildren,
  );

  const alignedIncluded = placedBySource.filter(
    item =>
      item.authored.placement.kind === OverlayPlacementKind.Aligned &&
      item.authored.sizeParticipation === LayoutSizeParticipation.Include,
  );
  let alignmentGuides: Array<LayoutAlignmentGuide> | undefined;
  if (alignedIncluded.length > 0) {
    alignmentGuides = [
      {
        name: BuiltinLayoutAlignmentGuideName.FirstBaseline,
        dimension: LayoutAlignmentGuideDimension.Y,
        position: outgoingOverlayGuide(BuiltinLayoutAlignmentGuideName.FirstBaseline, alignedIncluded, firstTarget),
      },
      {
        name: BuiltinLayoutAlignmentGuideName.LastBaseline,
        dimension: LayoutAlignmentGuideDimension.Y,
        position: outgoingOverlayGuide(BuiltinLayoutAlignmentGuideName.LastBaseline, alignedIncluded, lastTarget),
      },
    ];
  }

  return {
    children: [scope],
    allocationBounds: allocation,
    ...(alignmentGuides === undefined ? {} : { alignmentGuides }),
    artifact: createOverlayLayoutArtifact({ placedBySource, allocation, content, node, paintOrder }),
  };
}
