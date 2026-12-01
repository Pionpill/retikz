import type { CompositeCompileContext, CompositeCompileResult, LayoutChildResult } from '@retikz/core';
import { LayoutAxisProposalKind } from '@retikz/core';
import type { LayoutProbeChild, PairedFlowItem, PairedFlowPlan } from '@retikz/layout/compose';
import {
  LayoutAxisSizeKind,
  contentRectOf,
  measureLayoutChild,
  resolveLayoutSpacing,
  resolvePairedFlowIntrinsicMainProfile,
  resolvePairedFlowPlan,
  translatePairedFlowPlan,
  unionLayoutArtifactRects,
} from '@retikz/layout/compose';

import { RetikzStandardError, RetikzStandardErrorCode } from '../../shared/errors';
import { LegendContentKind, LegendDirection } from './constants';
import type { MeasuredLegendItem } from './layout';
import { createLegendRampStructure, pairedFlowItemsOf, translateLegendRampStructure } from './layout';
import {
  alignedContentX,
  finalTitleProbe,
  finishLegendLayout,
  geometryOf,
  paddingAxisSize,
  placeFinalChild,
  resolveAxis,
  rootProfile,
  titleAxisProfile,
} from './placement';
import type { CanonicalLegend, CanonicalLegendItemsContent } from './resolve';
import { resolveLegend } from './resolve';
import type { IRLegend, IRLegendItem, LegendArtifact, LegendRampArtifact } from './types';

/** 把已度量 item 与最终 probe 所需 handle 组合 */
type CompileMeasuredItem = MeasuredLegendItem &
  Readonly<{
    sampleHandle: LayoutProbeChild;
    labelHandle?: LayoutProbeChild;
  }>;

/** 从 Legend items 语义生成共享 paired flow 的纯 layout 输入 */
const pairedFlowOptionsOf = (content: CanonicalLegendItemsContent, items: ReadonlyArray<PairedFlowItem>) => ({
  direction: content.direction,
  wrap: content.wrap,
  gap: content.gap,
  pairGap: content.sampleGap,
  primaryAlignment: content.sampleAlign,
  secondaryAlignment: content.sampleAlign,
  secondaryAlignmentBasis: 'pair' as const,
  items,
});

/** 读取 paired flow plan 在指定物理轴上的 minimum/natural profile */
const pairedFlowAxisProfileOf = (
  plan: PairedFlowPlan,
  direction: CanonicalLegendItemsContent['direction'],
  axis: 'x' | 'y',
): Readonly<{ minimum: number; natural: number }> => {
  const mainAxis = direction === LegendDirection.Horizontal ? 'x' : 'y';
  return mainAxis === axis
    ? { minimum: plan.minimumMainSize, natural: plan.naturalMainSize }
    : { minimum: plan.minimumCrossSize, natural: plan.naturalCrossSize };
};

/** 调用共享 paired flow plan，并只在需要时提供最终内容预算 */
const pairedFlowPlanOf = (
  content: CanonicalLegendItemsContent,
  items: ReadonlyArray<PairedFlowItem>,
  options: Readonly<{ availableMainSize?: number }> = {},
): PairedFlowPlan =>
  resolvePairedFlowPlan({
    ...pairedFlowOptionsOf(content, items),
    ...(options.availableMainSize === undefined ? {} : { availableMainSize: options.availableMainSize }),
  });

/** 编译 Standard Legend ramp form 的 normalization、placement、replay 与 typed artifact */
const compileLegendRamp = (
  node: CanonicalLegend,
  context: CompositeCompileContext,
): CompositeCompileResult<LegendRampArtifact> => {
  if (node.content.kind !== LegendContentKind.Ramp) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.PipelineInvariant,
      message: 'Expected Legend ramp content',
      details: { contentKind: node.content.kind },
    });
  }

  const ramp = node.content;
  const titleHandle = node.title === undefined ? undefined : context.selectSourceChild(['title']);
  const sampleHandle = context.selectSourceChild(['content', 'sample']);
  const titleMeasured = titleHandle === undefined ? undefined : measureLayoutChild(context, titleHandle);
  const sampleMeasured = measureLayoutChild(context, sampleHandle);
  const measuredTicks = ramp.ticks.map((tick, sourceIndex) => {
    const labelHandle =
      tick.label === undefined ? undefined : context.selectSourceChild(['content', 'ticks', sourceIndex, 'label']);
    return {
      key: tick.key,
      sourceIndex,
      offset: tick.offset,
      ...(labelHandle === undefined ? {} : { labelHandle, label: measureLayoutChild(context, labelHandle).natural }),
    };
  });

  const localStructure = createLegendRampStructure(ramp, sampleMeasured.natural, measuredTicks);
  const padding = resolveLayoutSpacing(node.padding);
  const paddingX = paddingAxisSize(padding, 'x');
  const paddingY = paddingAxisSize(padding, 'y');

  const titleX = titleAxisProfile(titleMeasured, 'x');
  const bodyX = { minimum: localStructure.bounds.width, natural: localStructure.bounds.width };
  const allocationWidth = resolveAxis(node, context, 'x', rootProfile(titleX, bodyX, paddingX, 0, false));
  const contentWidth = Math.max(0, allocationWidth - paddingX);
  const titleResult = finalTitleProbe(context, titleHandle, contentWidth);
  const titleHeight = titleResult?.slotSize.height ?? 0;
  const effectiveTitleGap = titleResult === undefined ? 0 : node.titleGap;
  const bodyY = { minimum: localStructure.bounds.height, natural: localStructure.bounds.height };
  const allocationHeight = resolveAxis(
    node,
    context,
    'y',
    rootProfile({ minimum: titleHeight, natural: titleHeight }, bodyY, paddingY, effectiveTitleGap, true),
  );

  const allocation = Object.freeze({ x: 0, y: 0, width: allocationWidth, height: allocationHeight });
  const contentBounds = contentRectOf(allocation, padding);
  const structure = translateLegendRampStructure(localStructure, {
    x: alignedContentX(contentBounds, localStructure.bounds.width, node.contentAlign),
    y: contentBounds.y + titleHeight + effectiveTitleGap,
  });

  const sample = placeFinalChild(
    context,
    sampleHandle,
    structure.sampleSlot,
    'ramp-sample',
    0,
    allocation,
    node.overflow,
  );
  const finalTicks = structure.ticks.map(tick => {
    const measured = measuredTicks[tick.sourceIndex];
    const label =
      tick.labelSlot === null || measured.labelHandle === undefined
        ? null
        : placeFinalChild(
            context,
            measured.labelHandle,
            tick.labelSlot,
            `tick-label:${tick.key}`,
            tick.sourceIndex,
            allocation,
            node.overflow,
          );

    return { tick, label };
  });

  const bodyChildren = [sample, ...finalTicks.flatMap(tick => (tick.label === null ? [] : [tick.label]))];
  const bodyBounds = unionLayoutArtifactRects(bodyChildren.map(child => child.artifact.allocationBounds));

  const root = finishLegendLayout(context, node, allocation, contentBounds, titleHandle, titleResult, bodyChildren);

  return {
    children: root.children,
    allocationBounds: allocation,
    artifact: Object.freeze({
      kind: LegendContentKind.Ramp,
      container: root.container,
      title: root.title,
      bodyBounds,
      sample: sample.artifact,
      ticks: finalTicks.map(({ tick, label }) =>
        Object.freeze({
          key: tick.key,
          sourceIndex: tick.sourceIndex,
          anchor: tick.anchor,
          label: label?.artifact ?? null,
        }),
      ),
    }),
  };
};

/** 编译 Standard Legend items form 的 probe、布局、placement、replay 与 typed artifact */
export const compileLegend = (
  sourceLegend: IRLegend,
  context: CompositeCompileContext,
): CompositeCompileResult<LegendArtifact> => {
  const node = resolveLegend(sourceLegend);
  context = context.withScope(node);
  if (node.content.kind === LegendContentKind.Ramp) return compileLegendRamp(node, context);

  const titleHandle = node.title === undefined ? undefined : context.selectSourceChild(['title']);
  const titleMeasured = titleHandle === undefined ? undefined : measureLayoutChild(context, titleHandle);
  const measured: Array<CompileMeasuredItem> = node.content.items.map((authored: IRLegendItem, sourceIndex) => {
    const sampleHandle = context.selectSourceChild(['content', 'items', sourceIndex, 'sample']);
    const labelHandle =
      authored.label === undefined ? undefined : context.selectSourceChild(['content', 'items', sourceIndex, 'label']);
    return {
      authored,
      sourceIndex,
      sampleHandle,
      sample: measureLayoutChild(context, sampleHandle),
      ...(labelHandle === undefined ? {} : { labelHandle, label: measureLayoutChild(context, labelHandle) }),
    };
  });

  const padding = resolveLayoutSpacing(node.padding);
  const paddingX = paddingAxisSize(padding, 'x');
  const paddingY = paddingAxisSize(padding, 'y');
  const hasBody = measured.length > 0;
  const effectiveTitleGap = titleMeasured !== undefined && hasBody ? node.titleGap : 0;
  const titleX = titleAxisProfile(titleMeasured, 'x');

  const flowItems = pairedFlowItemsOf(measured);
  const flowOptions = pairedFlowOptionsOf(node.content, flowItems);
  const intrinsicMain = resolvePairedFlowIntrinsicMainProfile(flowOptions);

  let allocationWidth: number;
  let allocationHeight: number;
  let flowPlan: PairedFlowPlan;
  let titleResult: LayoutChildResult | undefined;

  if (node.content.direction === LegendDirection.Horizontal) {
    const preliminaryX = rootProfile(titleX, intrinsicMain, paddingX, 0, false);
    allocationWidth = resolveAxis(node, context, 'x', preliminaryX);
    const preliminaryContentWidth = Math.max(0, allocationWidth - paddingX);
    flowPlan = pairedFlowPlanOf(node.content, flowItems, { availableMainSize: preliminaryContentWidth });
    if (node.size.x.kind === LayoutAxisSizeKind.Content && context.proposal.x.kind !== LayoutAxisProposalKind.Exact) {
      const formedMain = pairedFlowAxisProfileOf(flowPlan, node.content.direction, 'x');
      allocationWidth = resolveAxis(node, context, 'x', rootProfile(titleX, formedMain, paddingX, 0, false));
    }

    const contentWidth = Math.max(0, allocationWidth - paddingX);
    titleResult = finalTitleProbe(context, titleHandle, contentWidth);
    const finalTitleY = {
      minimum: titleResult?.slotSize.height ?? 0,
      natural: titleResult?.slotSize.height ?? 0,
    };
    const rowsCross = pairedFlowAxisProfileOf(flowPlan, node.content.direction, 'y');
    allocationHeight = resolveAxis(
      node,
      context,
      'y',
      rootProfile(finalTitleY, rowsCross, paddingY, effectiveTitleGap, true),
    );
  } else {
    const unwrappedPlan = resolvePairedFlowPlan({ ...flowOptions, wrap: 'nowrap' });
    const preliminaryCross = pairedFlowAxisProfileOf(unwrappedPlan, node.content.direction, 'x');
    allocationWidth = resolveAxis(node, context, 'x', rootProfile(titleX, preliminaryCross, paddingX, 0, false));
    const preliminaryContentWidth = Math.max(0, allocationWidth - paddingX);
    titleResult = finalTitleProbe(context, titleHandle, preliminaryContentWidth);
    const finalTitleY = {
      minimum: titleResult?.slotSize.height ?? 0,
      natural: titleResult?.slotSize.height ?? 0,
    };
    const preliminaryY = rootProfile(finalTitleY, intrinsicMain, paddingY, effectiveTitleGap, true);
    allocationHeight = resolveAxis(node, context, 'y', preliminaryY);
    const preliminaryBodyHeight = Math.max(0, allocationHeight - paddingY - finalTitleY.natural - effectiveTitleGap);
    flowPlan = pairedFlowPlanOf(node.content, flowItems, { availableMainSize: preliminaryBodyHeight });
    if (node.size.y.kind === LayoutAxisSizeKind.Content && context.proposal.y.kind !== LayoutAxisProposalKind.Exact) {
      const formedMain = pairedFlowAxisProfileOf(flowPlan, node.content.direction, 'y');
      allocationHeight = resolveAxis(
        node,
        context,
        'y',
        rootProfile(finalTitleY, formedMain, paddingY, effectiveTitleGap, true),
      );
    }

    if (node.size.x.kind === LayoutAxisSizeKind.Content && context.proposal.x.kind !== LayoutAxisProposalKind.Exact) {
      const reconciledCross = pairedFlowAxisProfileOf(flowPlan, node.content.direction, 'x');
      const reconciled = resolveAxis(node, context, 'x', rootProfile(titleX, reconciledCross, paddingX, 0, false));
      allocationWidth = Math.max(allocationWidth, reconciled);
    }
  }

  const allocation = Object.freeze({ x: 0, y: 0, width: allocationWidth, height: allocationHeight });
  const contentBounds = contentRectOf(allocation, padding);
  const titleHeight = titleResult?.slotSize.height ?? 0;
  const structuralBodyWidth = flowPlan.bounds.width;
  const bodyOrigin = {
    x: alignedContentX(contentBounds, structuralBodyWidth, node.contentAlign),
    y: contentBounds.y + titleHeight + effectiveTitleGap,
  };
  const structuralPlacement = translatePairedFlowPlan(flowPlan, bodyOrigin);

  const finalItems = structuralPlacement.slots.map(slots => {
    const measuredItem = measured[slots.sourceIndex];
    const sample = placeFinalChild(
      context,
      measuredItem.sampleHandle,
      slots.primary,
      `sample:${measuredItem.authored.key}`,
      measuredItem.sourceIndex,
      allocation,
      node.overflow,
    );
    const label =
      slots.secondary === null || measuredItem.labelHandle === undefined
        ? null
        : placeFinalChild(
            context,
            measuredItem.labelHandle,
            slots.secondary,
            `label:${measuredItem.authored.key}`,
            measuredItem.sourceIndex,
            allocation,
            node.overflow,
          );
    const children = label === null ? [sample] : [sample, label];

    return { measured: measuredItem, sample, label, geometry: geometryOf(children) };
  });

  const bodyAllocationRects = finalItems.map(item => item.geometry.allocationBounds);
  const bodyBounds =
    structuralPlacement.lines.length === 0
      ? null
      : unionLayoutArtifactRects([structuralPlacement.bounds, ...bodyAllocationRects]);

  const root = finishLegendLayout(
    context,
    node,
    allocation,
    contentBounds,
    titleHandle,
    titleResult,
    finalItems.flatMap(item => (item.label === null ? [item.sample] : [item.sample, item.label])),
  );
  const artifactItems = finalItems.map(item =>
    Object.freeze({
      key: item.measured.authored.key,
      sourceIndex: item.measured.sourceIndex,
      geometry: item.geometry,
      sample: item.sample.artifact,
      label: item.label?.artifact ?? null,
    }),
  );

  return {
    children: root.children,
    allocationBounds: allocation,
    artifact: Object.freeze({
      kind: LegendContentKind.Items,
      container: root.container,
      title: root.title,
      bodyBounds,
      items: artifactItems,
    }),
  };
};
