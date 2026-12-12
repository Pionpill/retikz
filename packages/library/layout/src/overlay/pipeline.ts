import type {
  CompositeCompileContext,
  CompositeCompileResult,
  CompositeEvaluationResult,
  LayoutAlignmentGuide,
  LayoutAxisProposal,
  LayoutChildResult,
} from '@retikz/core';
import { BuiltinLayoutAlignmentGuideName, LayoutAlignmentGuideDimension, LayoutIntrinsicMode } from '@retikz/core';

import type { LayoutRect } from '../_layout';
import {
  LayoutAlignment,
  LayoutAlignmentWithBaseline,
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
  createLayoutScope,
  measureLayoutAxis,
  placedGuideCoordinate,
  requiredSourceChildProbe,
  resolveKnownLayoutAxisSize,
  resolveKnownLayoutContribution,
  resolveLayoutAxisSize,
  structuralGuideOffsetOf,
} from '../_layout';
import { createOverlayLayoutArtifact } from './artifact';
import type { PlacedOverlayItem } from './layout-state';
import { resolveOverlayLayout } from './resolve';
import { LayoutSizeParticipation, OverlayPlacementKind } from './schema';
import type { IROverlayLayout, OverlayLayoutArtifact } from './schema';
import type { OverlayHeightProfileItem, OverlayWidthProfileItem } from './solve';
import { placeOverlayItem, resolveOverlayHeight, resolveOverlayWidth, sortOverlayPaintOrder } from './solve';

/** 待测量与定位的叠放子项记录 */
type MeasuredOverlayItem = Pick<PlacedOverlayItem, 'authored' | 'sourceIndex'>;

/** 仅包含水平槽位宽度的轻量测量结果 */
type OverlayWidthResult = { slotSize: { width: number } };

/** 垂直测量阶段的返回结果，基线对齐子项保留完整试算结果，其余子项仅保留槽位高度 */
type OverlayYResult = LayoutChildResult | { slotSize: { height: number } };

/**
 * 测量单个叠放子项在指定固有模式下的水平槽位宽度
 * @description 坐标定位子项若声明了显式宽高则按精确尺寸试算，否则按当前固有模式测量；对齐定位子项在容器存在有限垂直约束时会扣除上下外边距作为垂直上限参考
 * @param context 核心编译器传入的求值上下文
 * @param item 待测量的叠放子项
 * @param mode 当前请求的固有尺寸测量模式
 * @param finiteYLimit 容器内容区域的有限垂直高度上限；无有限上限时为 `undefined`
 * @returns 仅包含水平槽位宽度的测量结果
 */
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

/**
 * 计算叠加容器两侧内边距后的单轴总贡献尺寸
 * @param content 容器内容区域在该轴上的需求尺寸
 * @param start 轴起始侧的容器内边距
 * @param end 轴结束侧的容器内边距
 * @returns 包含两侧内边距的容器总尺寸贡献
 */
const containerContribution = (content: number, start: number, end: number): number =>
  compensatedLayoutSum([start, content, end]);

/**
 * 计算叠放容器对外暴露的首基线或末基线垂直坐标
 * @description 若存在参与对应基线对齐的子项则直接返回共享基线目标；否则按作者声明正序（首基线）或逆序（末基线）查找首个具备真实基线的子项，均无真实基线时回退到首项边界
 * @param name 需要提取的内置基线名称
 * @param placed 参与容器尺寸计算的对齐模式已定位子项列表（非空）
 * @param baselineTarget 已求解的共享基线目标坐标；无对应基线参与者时为 `undefined`
 * @returns 相对叠放容器坐标系的基线垂直坐标
 */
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

/**
 * 编译叠放布局节点并生成完整的布局结果与编译产物
 * @description 依次完成配置解析、水平与垂直尺寸测量、对齐与坐标锚点定位、基线对齐协调、按层级顺序回放子项以及布局产物组装
 * @param sourceLayout 叠放布局的声明式输入节点
 * @param context 核心编译器传入的完整布局求值上下文
 * @returns 包含布局作用域子节点、容器分配边界、对外基线引导与叠放布局产物的完整编译结果
 */
export function compileOverlayLayout(
  sourceLayout: IROverlayLayout,
  context: CompositeCompileContext & { evaluation: Readonly<{ kind: 'layout' }> },
): CompositeCompileResult<OverlayLayoutArtifact>;
/**
 * 按求值上下文需求编译叠放布局，返回完整布局结果或指定坐标轴的尺寸贡献
 * @description 当上下文仅请求单轴或双轴尺寸贡献时，会在计算出对应轴尺寸后提前返回，跳过最终子项回放与产物生成
 * @param sourceLayout 叠放布局的声明式输入节点
 * @param context 核心编译器传入的布局或尺寸贡献求值上下文
 * @returns 完整布局编译结果或对应坐标轴的尺寸贡献结果
 */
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
      alignment === LayoutAlignmentWithBaseline.FirstBaseline || alignment === LayoutAlignmentWithBaseline.LastBaseline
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
        if (
          alignment === LayoutAlignmentWithBaseline.FirstBaseline ||
          alignment === LayoutAlignmentWithBaseline.LastBaseline
        ) {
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
    if (
      authored.placement.kind === OverlayPlacementKind.Aligned &&
      alignment === LayoutAlignmentWithBaseline.FirstBaseline
    ) {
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
    } else if (
      authored.placement.kind === OverlayPlacementKind.Aligned &&
      alignment === LayoutAlignmentWithBaseline.LastBaseline
    ) {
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

  const artifact = createOverlayLayoutArtifact({ placedBySource, allocation, content });
  const scope = createLayoutScope(context, outputChildren, allocation, node.overflow, artifact);
  return {
    children: [scope],
    allocationBounds: allocation,
    ...(alignmentGuides === undefined ? {} : { alignmentGuides }),
    artifact,
  };
}
