import type {
  CompositeCompileChild,
  CompositeBoundChild,
  IRChild,
  LayoutChildResult,
  CompositeCompileContext,
  LayoutProposal,
} from '@retikz/core';
import {
  categoricalColorAt,
  createContractViolationError,
  LayoutAxisProposalKind,
  LayoutChildProbeKind,
  LayoutIntrinsicMode,
  naturalLayoutProposal,
} from '@retikz/core';

import { layoutGuideKey, localLayoutGuides } from '../guides/context';
import type { LayoutArtifact } from '../schema';
import { createLayoutArtifactItem } from './artifact';
import { LayoutOverflow } from './constants';
import type { LayoutRect } from './geometry';
import { layoutClipOf } from './geometry';
import type { LayoutArtifactItemBase } from './schema';

/** 可提交给布局探测的子项输入，可以是原始 IR 子节点或已绑定上下文的复合子节点句柄 */
export type LayoutProbeChild = IRChild | CompositeBoundChild;

/** 子项在最小尺寸与自然尺寸两种固有提案下的布局测量结果 */
export type MeasuredLayoutChild = Readonly<{
  /** 最小尺寸提案下的测量结果 */
  minimum: LayoutChildResult;
  /** 自然尺寸提案下的测量结果 */
  natural: LayoutChildResult;
}>;

/** 子项完成最终定位后的布局结果、槽位边界、平移量与通用布局产物 */
export type PlacedLayoutChild = Readonly<{
  /** 最终采用的子元素布局结果 */
  result: LayoutChildResult;
  /** 父布局为该子元素分配的槽位边界 */
  slotBounds: LayoutRect;
  /** 将真实分配边界定位到父槽位的平移量 */
  translation: Readonly<{
    /** 水平平移量 */
    x: number;
    /** 垂直平移量 */
    y: number;
  }>;
  /** 包含身份、槽位、边界与平移的基础布局产物 */
  baseArtifact: LayoutArtifactItemBase;
}>;

/**
 * 根据槽位矩形的宽高构造水平与垂直双轴的精确尺寸提案
 *
 * @param slot 提供目标宽高的槽位矩形
 * @returns 双轴均为精确尺寸模式的布局提案
 */
export const exactLayoutProposal = (slot: LayoutRect): LayoutProposal => ({
  x: { kind: LayoutAxisProposalKind.Exact, value: slot.width },
  y: { kind: LayoutAxisProposalKind.Exact, value: slot.height },
});

const MINIMUM_LAYOUT_PROPOSAL: LayoutProposal = {
  x: { kind: LayoutAxisProposalKind.Intrinsic, mode: LayoutIntrinsicMode.Minimum },
  y: { kind: LayoutAxisProposalKind.Intrinsic, mode: LayoutIntrinsicMode.Minimum },
};

/**
 * 构造水平与垂直双轴一致的固有尺寸提案
 *
 * @param mode 固有尺寸测量模式，指定请求最小尺寸或自然尺寸
 * @returns 双轴均为对应固有尺寸模式的布局提案
 */
export const intrinsicLayoutProposal = (mode: LayoutIntrinsicMode): LayoutProposal =>
  mode === LayoutIntrinsicMode.Minimum ? MINIMUM_LAYOUT_PROPOSAL : naturalLayoutProposal;

/**
 * 对子项执行一次必须成功的布局探测，探测失败时直接通过编译上下文上报原始错误
 *
 * @param context 当前复合组件的编译上下文
 * @param handle 待探测的子节点或已绑定子节点句柄
 * @param proposal 传递给子项的双轴布局提案
 * @returns 子项在给定提案下的布局结果
 */
export const requiredLayoutProbe = (
  context: CompositeCompileContext,
  handle: LayoutProbeChild,
  proposal: LayoutProposal,
): LayoutChildResult => {
  const probe = context.layoutChild(handle, proposal);
  if (probe.kind === LayoutChildProbeKind.Failed) return context.raise(probe.failure);
  return probe.result;
};

/**
 * 分别以最小尺寸和自然尺寸两种固有提案探测子项，获取其基础尺寸表现
 *
 * @param context 当前复合组件的编译上下文
 * @param handle 待测量的子节点或已绑定子节点句柄
 * @returns 包含最小尺寸与自然尺寸两组布局结果的对象
 */
export const measureLayoutChild = (
  context: CompositeCompileContext,
  handle: LayoutProbeChild,
): MeasuredLayoutChild => ({
  minimum: requiredLayoutProbe(context, handle, intrinsicLayoutProposal(LayoutIntrinsicMode.Minimum)),
  natural: requiredLayoutProbe(context, handle, intrinsicLayoutProposal(LayoutIntrinsicMode.Natural)),
});

/**
 * 按最终槽位完成子项布局探测、平移量计算与通用子项产物构造
 *
 * 若未提供 `input.existingResult`，会以槽位宽高发起一次精确尺寸探测；随后计算将子项分配边界起点对齐到槽位起点所需的平移量并生成基础产物
 *
 * @param input 编译上下文、子项句柄、最终槽位矩形、有效键、来源索引及可选的已缓存布局结果
 * @returns 包含布局结果、槽位边界、平移量与基础布局产物的放置结果
 */
export const placeLayoutChild = (
  input: Readonly<{
    context: CompositeCompileContext;
    handle: LayoutProbeChild;
    slotBounds: LayoutRect;
    key: string;
    sourceIndex: number;
    existingResult?: LayoutChildResult;
  }>,
): PlacedLayoutChild => {
  const result =
    input.existingResult ?? requiredLayoutProbe(input.context, input.handle, exactLayoutProposal(input.slotBounds));
  const translation = {
    x: input.slotBounds.x - result.allocationBounds.x,
    y: input.slotBounds.y - result.allocationBounds.y,
  };
  const baseArtifact = createLayoutArtifactItem({
    key: input.key,
    sourceIndex: input.sourceIndex,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
    slotBounds: input.slotBounds,
    result,
    translation,
  });

  return {
    result,
    slotBounds: input.slotBounds,
    translation,
    baseArtifact,
  };
};

/**
 * 按各子项计算好的最终平移量重放其布局结果，生成待输出的子编译节点列表
 *
 * @param context 当前复合组件的编译上下文
 * @param children 已确定布局结果与平移量的子项列表
 * @returns 附带平移变换的重放子节点数组
 */
export const replayPlacedChildren = (
  context: CompositeCompileContext,
  children: ReadonlyArray<Pick<PlacedLayoutChild, 'result' | 'translation'>>,
): Array<CompositeCompileChild> =>
  children.map(child =>
    context.replay(child.result, {
      transforms: [{ kind: 'translate', x: child.translation.x, y: child.translation.y }],
    }),
  );

/**
 * 为布局容器创建输出作用域，按需叠加顶层调试辅助线并应用容器溢出裁剪
 *
 * 当提供了 `artifact` 且当前容器或继承上下文配置了布局辅助线绘制函数时，会将辅助线包裹为仅绘制、忽略指针事件的最高层级作用域追加在普通子项之后，并与子项共用同一容器裁剪
 *
 * @param context 当前复合组件的编译上下文
 * @param children 已排布好的普通子项节点列表
 * @param allocation 容器自身的分配矩形，用于裁剪模式下确定裁剪范围
 * @param overflow 容器的视觉溢出策略
 * @param artifact 可选的布局编译产物，提供时用于驱动布局辅助线绘制
 * @returns 包裹后的容器复合子节点
 */
export const createLayoutScope = (
  context: CompositeCompileContext,
  children: ReadonlyArray<CompositeCompileChild>,
  allocation: LayoutRect,
  overflow: LayoutOverflow,
  artifact?: LayoutArtifact,
): CompositeCompileChild => {
  let scopeChildren = children;
  if (artifact !== undefined) {
    const input = localLayoutGuides(context);
    const local = input?.guides;
    const draw = typeof local === 'function' ? local : (local?.draw ?? context.readContext(layoutGuideKey));
    if (draw !== undefined) {
      const guides = draw(artifact, {
        color: categoricalColorAt(context.theme.colors.categorical, input?.colorIndex ?? 0),
      });
      if (!Array.isArray(guides))
        throw createContractViolationError('Layout guides must return an array of drawing elements.');
      if (guides.length)
        scopeChildren = [
          ...children,
          context.createScope({ paintOnly: true, pointerEvents: 'none', zIndex: Number.MAX_SAFE_INTEGER }, guides),
        ];
    }
  }
  return context.createScope(overflow === LayoutOverflow.Clip ? { clip: layoutClipOf(allocation) } : {}, scopeChildren);
};

/**
 * 重放已定位的子项列表，并按容器溢出策略建立包含必要裁剪的布局作用域
 *
 * @param context 当前复合组件的编译上下文
 * @param children 已确定布局结果与平移量的子项列表
 * @param allocation 容器自身的分配矩形，用于裁剪模式下确定裁剪范围
 * @param overflow 容器的视觉溢出策略
 * @returns 包含全部重放子项的容器复合子节点
 */
export const replayLayoutChildren = (
  context: CompositeCompileContext,
  children: ReadonlyArray<Pick<PlacedLayoutChild, 'result' | 'translation'>>,
  allocation: LayoutRect,
  overflow: LayoutOverflow,
): CompositeCompileChild => createLayoutScope(context, replayPlacedChildren(context, children), allocation, overflow);
