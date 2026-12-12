import type { CompositeCompileContext, CompositeCompileResult, LayoutChildResult } from '@retikz/core';
import { LayoutAxisProposalKind } from '@retikz/core';
import type { LayoutProbeChild, PairedFlowItem, PairedFlowPlan } from '@retikz/layout';
import {
  LayoutAxisSizeKind,
  contentRectOf,
  measureLayoutChild,
  resolvePairedFlowIntrinsicMainProfile,
  resolvePairedFlowPlan,
  translatePairedFlowPlan,
  unionLayoutArtifactRects,
} from '@retikz/layout';

import { RetikzStandardError, RetikzStandardErrorCode } from '../../_shared/errors';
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
import type { IRLegend, IRLegendItem, LegendArtifact, LegendRampArtifact } from './schema';

/** 在已测量的离散图例项基础上附带子元素句柄，用于最终放置与重放 */
type CompileMeasuredItem = MeasuredLegendItem &
  Readonly<{
    /** 视觉样本对应的子元素句柄 */
    sampleHandle: LayoutProbeChild;
    /** 说明标签对应的子元素句柄 */
    labelHandle?: LayoutProbeChild;
  }>;

/** 根据规范化离散图例配置与测量条目构造共享成对流式布局的输入参数 */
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

/** 从成对流式布局方案中读取指定物理坐标轴上的最小尺寸与自然尺寸 */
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

/** 计算离散图例的成对流式布局方案，在提供主轴可用空间时按预算执行折行或折列 */
const pairedFlowPlanOf = (
  content: CanonicalLegendItemsContent,
  items: ReadonlyArray<PairedFlowItem>,
  options: Readonly<{ availableMainSize?: number }> = {},
): PairedFlowPlan =>
  resolvePairedFlowPlan({
    ...pairedFlowOptionsOf(content, items),
    ...(options.availableMainSize === undefined ? {} : { availableMainSize: options.availableMainSize }),
  });

/**
 * 编译连续色带形态的图例，完成样本与刻度测量、坐标归一化、最终放置及产物构建
 * @param node 已解析默认值的连续图例配置
 * @param context 当前图例复合节点的编译上下文
 * @returns 包含已重放子节点、整体分配边界与连续图例产物的编译结果
 * @throws `RetikzStandardError` 当传入节点的 `content.kind` 不是 `LegendContentKind.Ramp` 时抛出
 */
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
  const padding = node.padding;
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

  const sample = placeFinalChild(context, sampleHandle, structure.sampleSlot, 'ramp-sample', 0);
  const finalTicks = structure.ticks.map(tick => {
    const measured = measuredTicks[tick.sourceIndex];
    const label =
      tick.labelSlot === null || measured.labelHandle === undefined
        ? null
        : placeFinalChild(context, measured.labelHandle, tick.labelSlot, `tick-label:${tick.key}`, tick.sourceIndex);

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

/**
 * 编译标准图例复合节点，按内容形态分发并生成最终渲染子树与布局观测产物
 * @description 先补齐容器盒模型与内容布局默认值，再根据 `content.kind` 执行对应流程：连续色带形态委托给连续图例编译分支；离散条目形态则依次测量标题与各图例项、按水平或垂直主轴协商容器宽高并执行成对流式排版，最后统一放置标题与正文并输出图例产物
 * @param sourceLegend 待编译的图例 IR 配置
 * @param context 复合节点编译上下文
 * @returns 包含最终子节点列表、分配边界以及离散或连续图例产物的编译结果
 */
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

  const padding = node.padding;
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
