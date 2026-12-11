import type {
  CompositeCompileChild,
  CompositeCompileContext,
  CompositeCompileScopeProps,
  LayoutChildResult,
} from '@retikz/core';
import { LayoutAxisProposalKind } from '@retikz/core';
import type {
  LayoutArtifactContainer,
  LayoutArtifactItemBase,
  LayoutProbeChild,
  LayoutRect,
  PlacedLayoutChild,
} from '@retikz/layout';
import {
  LayoutAlignment,
  compensatedLayoutSum,
  intrinsicLayoutProposal,
  placeLayoutChild,
  replayLayoutChildren,
  requiredLayoutProbe,
  resolveFlexLineCrossMetrics,
  resolveFlexLineMainProfile,
  resolveLayoutAxisSize,
  unionLayoutArtifactRects,
} from '@retikz/layout';

import type { MeasuredLegendChild } from './layout';
import type { CanonicalLegend } from './resolve';
import type { LegendArtifactGeometry, LegendPlacedChildArtifact } from './schema';

/** 已完成最终放置并附带图例对外子元素几何产物的布局子项 */
type FinalPlacedChild = PlacedLayoutChild &
  Readonly<{
    /** 面向外部公开的图例子元素放置几何产物 */
    artifact: LegendPlacedChildArtifact;
  }>;

/** 从规范化图例配置中剥离图例专属布局字段，保留透传给根作用域的通用属性 */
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

/**
 * 计算容器内边距在指定物理坐标轴上的两侧总和
 *
 * @param padding 展开后的四边内边距数值
 * @param axis 目标坐标轴，`'x'` 汇总左右内边距，`'y'` 汇总上下内边距
 * @returns 经误差补偿求和后的轴向总内边距
 */
export const paddingAxisSize = (
  padding: Readonly<{ top: number; right: number; bottom: number; left: number }>,
  axis: 'x' | 'y',
): number =>
  axis === 'x'
    ? compensatedLayoutSum([padding.left, padding.right])
    : compensatedLayoutSum([padding.top, padding.bottom]);

/**
 * 提取图例标题在指定物理坐标轴上的最小尺寸与自然尺寸，无标题时两者均为 `0`
 *
 * @param title 已测量的标题子元素结果，未声明标题时为 `undefined`
 * @param axis 目标坐标轴
 * @returns 标题在该轴上的最小与自然尺寸
 */
export const titleAxisProfile = (
  title: MeasuredLegendChild | undefined,
  axis: 'x' | 'y',
): Readonly<{ minimum: number; natural: number }> => ({
  minimum: title === undefined ? 0 : axis === 'x' ? title.minimum.slotSize.width : title.minimum.slotSize.height,
  natural: title === undefined ? 0 : axis === 'x' ? title.natural.slotSize.width : title.natural.slotSize.height,
});

/** 将标题或正文的最小与自然尺寸封装为零边距、不伸缩的弹性布局项描述 */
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

/** 合并标题与正文两个结构块在交叉轴上的尺寸，分别取两者最小尺寸与自然尺寸的较大值 */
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

/**
 * 合并标题、正文、标题间距与容器内边距，得到图例根容器在单轴上的最小与自然尺寸
 *
 * @param title 标题在该轴上的最小与自然尺寸
 * @param body 正文在该轴上的最小与自然尺寸
 * @param paddingSize 该轴两侧内边距之和
 * @param titleGap 标题与正文之间的间距，仅在堆叠方向生效
 * @param stackTitle 为 `true` 时沿当前轴纵向累加标题、间距与正文；为 `false` 时取标题与正文两者的较大值
 * @returns 图例根容器在该轴上的最小与自然尺寸
 */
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

/**
 * 按容器尺寸策略与父级布局提案解析图例在指定物理轴上的最终分配尺寸
 *
 * @param node 规范化后的图例配置
 * @param context 复合节点编译上下文
 * @param axis 目标坐标轴
 * @param profile 图例根容器在该轴上的最小与自然尺寸
 * @returns 解析得到的该轴最终分配尺寸
 */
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

/**
 * 在确定的内容区域宽度下对标题执行最终测量，高度保持自然尺寸探测
 *
 * @param context 复合节点编译上下文
 * @param handle 标题子元素句柄，未声明标题时为 `undefined`
 * @param contentWidth 图例内容区域的最终可用宽度
 * @returns 标题的最终测量结果，无标题时返回 `undefined`
 */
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

/**
 * 按水平对齐方式计算结构块左上角在图例内容区域中的横坐标
 *
 * 当结构块宽度超过内容区域宽度时，直接按差值计算偏移，不做下界截断
 *
 * @param contentBounds 图例内容区域矩形
 * @param structuralWidth 待对齐结构块的宽度
 * @param alignment 内容水平对齐方式
 * @returns 对齐后的结构块左上角横坐标
 */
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

/** 提取共享布局子项产物中的槽位、分配边界、视觉边界与平移量，构造成图例子元素产物 */
const stripPlacedArtifact = (artifact: LayoutArtifactItemBase): LegendPlacedChildArtifact => {
  return Object.freeze({
    slotBounds: artifact.slotBounds,
    allocationBounds: artifact.allocationBounds,
    visualBounds: artifact.visualBounds,
    translation: artifact.translation,
  });
};

/**
 * 按目标槽位完成图例子元素的精确探测与最终定位，并生成可观测放置产物
 *
 * @param context 复合节点编译上下文
 * @param handle 子元素句柄
 * @param slotBounds 目标布局槽位矩形
 * @param key 子元素在布局流程中的标识名
 * @param sourceIndex 子元素在来源集合中的零基索引
 * @param existingResult 可选的已有测量结果，传入后可直接复用而避免重复探测
 * @returns 包含布局放置信息与图例子元素产物的最终放置对象
 */
export const placeFinalChild = (
  context: CompositeCompileContext,
  handle: LayoutProbeChild,
  slotBounds: LayoutRect,
  key: string,
  sourceIndex: number,
  existingResult?: LayoutChildResult,
): FinalPlacedChild => {
  const placed = placeLayoutChild({
    context,
    handle,
    slotBounds,
    key,
    sourceIndex,
    ...(existingResult === undefined ? {} : { existingResult }),
  });
  return Object.freeze({
    ...placed,
    artifact: stripPlacedArtifact(placed.baseArtifact),
  });
};

/**
 * 汇总一组已放置子元素的分配边界并集与视觉边界并集
 *
 * @param children 参与聚合的已放置图例子元素列表
 * @returns 聚合后的分配边界与视觉边界
 */
export const geometryOf = (children: ReadonlyArray<FinalPlacedChild>): LegendArtifactGeometry => {
  const allocationBounds = unionLayoutArtifactRects(children.map(child => child.artifact.allocationBounds));
  const visualBounds = unionLayoutArtifactRects(children.map(child => child.artifact.visualBounds));

  return Object.freeze({
    allocationBounds,
    visualBounds,
  });
};

/**
 * 放置可选标题并合并正文子元素，生成共享根作用域、容器几何产物与标题产物
 *
 * @param context 复合节点编译上下文
 * @param node 规范化后的图例配置
 * @param allocation 图例整体的分配边界矩形
 * @param contentBounds 扣除内边距后的内容区域矩形
 * @param titleHandle 标题子元素句柄，无标题时为 `undefined`
 * @param titleResult 标题最终测量结果，无标题时为 `undefined`
 * @param body 已完成最终放置的正文子元素列表
 * @returns 供编译结果返回的根作用域子节点列表、容器几何产物以及标题放置产物
 */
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
  container: LayoutArtifactContainer;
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
      : placeFinalChild(context, titleHandle, titleSlot, 'title', 0, titleResult);

  const placed = title === null ? body : [title, ...body];
  const children: Array<CompositeCompileChild> = [
    context.createScope(authoredScopePropsOf(node), [replayLayoutChildren(context, placed, allocation, node.overflow)]),
  ];
  const container = Object.freeze({ allocationBounds: allocation, contentBounds });
  return { children, container, title: title?.artifact ?? null };
};
