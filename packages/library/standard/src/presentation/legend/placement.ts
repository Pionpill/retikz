import type {
  CompositeCompileChild,
  CompositeCompileContext,
  CompositeCompileScopeProps,
  LayoutChildResult,
} from '@retikz/core';
import { LayoutAxisProposalKind } from '@retikz/core';
import type { LayoutArtifactItemBase, LayoutProbeChild, LayoutRect, PlacedLayoutChild } from '@retikz/layout/compose';
import {
  LayoutAlignment,
  compensatedLayoutSum,
  createLayoutArtifactContainer,
  intrinsicLayoutProposal,
  placeLayoutChild,
  replayLayoutChildren,
  requiredLayoutProbe,
  resolveFlexLineCrossMetrics,
  resolveFlexLineMainProfile,
  resolveLayoutAxisSize,
  unionLayoutArtifactRects,
} from '@retikz/layout/compose';

import type { MeasuredLegendChild } from './layout';
import type { CanonicalLegend } from './resolve';
import type { LegendArtifactGeometry, LegendPlacedChildArtifact } from './types';

/** 保存 child 最终放置与 Legend 专属 artifact 所需状态 */
type FinalPlacedChild = PlacedLayoutChild &
  Readonly<{
    /** 对外暴露的 Legend child placement artifact */
    artifact: LegendPlacedChildArtifact;
  }>;

/** 从 Legend 领域字段中分离 authored root Scope 的 Core 属性 */
const authoredScopePropsOf = (node: CanonicalLegend): CompositeCompileScopeProps => {
  const {
    namespace: _namespace,
    type: _type,
    title,
    titleGap,
    contentAlign,
    size,
    padding,
    overflow,
    content,
    ...scopeProps
  } = node;
  void _namespace;
  void _type;
  void title;
  void titleGap;
  void contentAlign;
  void size;
  void padding;
  void overflow;
  void content;

  return scopeProps;
};

/** 计算指定物理轴两端 padding 的补偿求和 */
export const paddingAxisSize = (
  padding: Readonly<{ top: number; right: number; bottom: number; left: number }>,
  axis: 'x' | 'y',
): number =>
  axis === 'x'
    ? compensatedLayoutSum([padding.left, padding.right])
    : compensatedLayoutSum([padding.top, padding.bottom]);

/** 取得 title 在指定物理轴的 minimum / natural contribution */
export const titleAxisProfile = (
  title: MeasuredLegendChild | undefined,
  axis: 'x' | 'y',
): Readonly<{ minimum: number; natural: number }> => ({
  minimum: title === undefined ? 0 : axis === 'x' ? title.minimum.slotSize.width : title.minimum.slotSize.height,
  natural: title === undefined ? 0 : axis === 'x' ? title.natural.slotSize.width : title.natural.slotSize.height,
});

/** 把 title 或 body 的 intrinsic profile 映射成无 margin 的 Flex item */
const profileFlexItemOf = (
  key: string,
  sourceIndex: number,
  profile: Readonly<{ minimum: number; natural: number }>,
): Readonly<{
  key: string;
  sourceIndex: number;
  flexBaseSlot: number;
  min: number;
  grow: number;
  shrink: number;
  marginStart: number;
  marginEnd: number;
}> => ({
  key,
  sourceIndex,
  flexBaseSlot: profile.natural,
  min: profile.minimum,
  grow: 0,
  shrink: 0,
  marginStart: 0,
  marginEnd: 0,
});

/** 使用共享 Flex cross metrics 读取两个结构块的最大 cross profile */
const flexCrossProfileOf = (
  first: Readonly<{ minimum: number; natural: number }>,
  second: Readonly<{ minimum: number; natural: number }>,
): Readonly<{ minimum: number; natural: number }> => ({
  minimum: resolveFlexLineCrossMetrics([
    { slotSize: first.minimum, marginStart: 0, marginEnd: 0, alignment: LayoutAlignment.Start },
    { slotSize: second.minimum, marginStart: 0, marginEnd: 0, alignment: LayoutAlignment.Start },
  ]).size,
  natural: resolveFlexLineCrossMetrics([
    { slotSize: first.natural, marginStart: 0, marginEnd: 0, alignment: LayoutAlignment.Start },
    { slotSize: second.natural, marginStart: 0, marginEnd: 0, alignment: LayoutAlignment.Start },
  ]).size,
});

/** 合并 title、body、gap 与 padding 为根容器轴向 profile */
export const rootProfile = (
  title: Readonly<{ minimum: number; natural: number }>,
  body: Readonly<{ minimum: number; natural: number }>,
  paddingSize: number,
  titleGap: number,
  stackTitle: boolean,
): Readonly<{ minimum: number; natural: number }> => {
  const profileItems = [profileFlexItemOf('title', 0, title), profileFlexItemOf('body', 1, body)];
  const profile = stackTitle
    ? resolveFlexLineMainProfile(profileItems, [0, 1], titleGap)
    : flexCrossProfileOf(title, body);

  return {
    minimum: compensatedLayoutSum([paddingSize, profile.minimum]),
    natural: compensatedLayoutSum([paddingSize, profile.natural]),
  };
};

/** 通过共享 Box size policy 解析 Legend 单轴 allocation */
export const resolveAxis = (
  node: CanonicalLegend,
  context: CompositeCompileContext,
  axis: 'x' | 'y',
  profile: Readonly<{ minimum: number; natural: number }>,
): number =>
  resolveLayoutAxisSize({
    axis,
    policy: node.size[axis],
    proposal: context.proposal[axis],
    minimumContribution: profile.minimum,
    naturalContribution: profile.natural,
  }).allocationSize;

/** 在最终 content width 下取得 title 的 range / natural probe */
export const finalTitleProbe = (
  context: CompositeCompileContext,
  handle: LayoutProbeChild | undefined,
  contentWidth: number,
): LayoutChildResult | undefined =>
  handle === undefined
    ? undefined
    : requiredLayoutProbe(context, handle, {
        x: { kind: LayoutAxisProposalKind.Range, min: 0, max: contentWidth },
        y: intrinsicLayoutProposal('natural').y,
      });

/** 按 Legend content box 的物理 x 轴对齐结构块，不钳制负剩余空间 */
export const alignedContentX = (
  contentBounds: LayoutRect,
  structuralWidth: number,
  alignment: CanonicalLegend['contentAlign'],
): number => {
  if (alignment === LayoutAlignment.End) return contentBounds.x + contentBounds.width - structuralWidth;
  if (alignment === LayoutAlignment.Center) {
    return contentBounds.x + (contentBounds.width - structuralWidth) / 2;
  }

  return contentBounds.x;
};

/** 从共享布局 artifact 提取 Legend 对外 child placement */
const stripPlacedArtifact = (artifact: LayoutArtifactItemBase): LegendPlacedChildArtifact => {
  return Object.freeze({
    slotBounds: artifact.slotBounds,
    allocationBounds: artifact.allocationBounds,
    visualBounds: artifact.visualBounds,
    visibleBounds: artifact.visibleBounds,
    translation: artifact.translation,
    overflow: artifact.overflow,
  });
};

/** 完成 child exact probe、平移与可观察 placement artifact */
export const placeFinalChild = (
  context: CompositeCompileContext,
  handle: LayoutProbeChild,
  slotBounds: LayoutRect,
  key: string,
  sourceIndex: number,
  containerAllocation: LayoutRect,
  overflow: CanonicalLegend['overflow'],
  existingResult?: LayoutChildResult,
): FinalPlacedChild => {
  const placed = placeLayoutChild({
    context,
    handle,
    slotBounds,
    key,
    sourceIndex,
    containerAllocation,
    overflow,
    ...(existingResult === undefined ? {} : { existingResult }),
  });
  return Object.freeze({
    ...placed,
    artifact: stripPlacedArtifact(placed.baseArtifact),
  });
};

/** 汇总一组已放置 child 的 allocation、visual 与 visible 几何 */
export const geometryOf = (children: ReadonlyArray<FinalPlacedChild>): LegendArtifactGeometry => {
  const allocationBounds = unionLayoutArtifactRects(children.map(child => child.artifact.allocationBounds));
  const visualBounds = unionLayoutArtifactRects(children.map(child => child.artifact.visualBounds));
  const visible = children.flatMap(child =>
    child.artifact.visibleBounds === null ? [] : [child.artifact.visibleBounds],
  );

  return Object.freeze({
    allocationBounds,
    visualBounds,
    visibleBounds: visible.length === 0 ? null : unionLayoutArtifactRects(visible),
  });
};

/** 提交标题和已排布内容，共享根作用域与容器产物 */
export const finishLegendLayout = (
  context: CompositeCompileContext,
  node: CanonicalLegend,
  allocation: LayoutRect,
  contentBounds: LayoutRect,
  titleHandle: LayoutProbeChild | undefined,
  titleResult: LayoutChildResult | undefined,
  body: Array<FinalPlacedChild>,
): {
  children: Array<CompositeCompileChild>;
  container: ReturnType<typeof createLayoutArtifactContainer>;
  title: LegendPlacedChildArtifact | null;
} => {
  const titleSlot =
    titleResult === undefined
      ? undefined
      : Object.freeze({
          x: alignedContentX(contentBounds, titleResult.slotSize.width, node.contentAlign),
          y: contentBounds.y,
          width: titleResult.slotSize.width,
          height: titleResult.slotSize.height,
        });
  const title =
    titleHandle === undefined || titleResult === undefined || titleSlot === undefined
      ? null
      : placeFinalChild(context, titleHandle, titleSlot, 'title', 0, allocation, node.overflow, titleResult);

  const placed = title === null ? body : [title, ...body];
  const children: Array<CompositeCompileChild> = [
    context.createScope(authoredScopePropsOf(node), [replayLayoutChildren(context, placed, allocation, node.overflow)]),
  ];
  const container = createLayoutArtifactContainer(
    allocation,
    contentBounds,
    placed.map(child => child.baseArtifact),
  );
  return { children, container, title: title?.artifact ?? null };
};
