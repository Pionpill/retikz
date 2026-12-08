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
import type { LayoutArtifact } from '../types';
import { createLayoutArtifactItem } from './artifact';
import { LayoutOverflow } from './constants';
import type { LayoutRect } from './geometry';
import { layoutClipOf } from './geometry';
import type { LayoutArtifactItemBase } from './types';

/** 待测量子项；作者槽位由 Core bound child 携带 */
export type LayoutProbeChild = IRChild | CompositeBoundChild;

/** child 在 minimum 与 natural intrinsic proposal 下的结构结果 */
export type MeasuredLayoutChild = Readonly<{
  /** 最小尺寸提案下的测量结果 */
  minimum: LayoutChildResult;
  /** 自然尺寸提案下的测量结果 */
  natural: LayoutChildResult;
}>;

/** child 最终 slot、translation 与共享布局 artifact */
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
  /** 包含身份、边界及可见范围的基础布局产物 */
  baseArtifact: LayoutArtifactItemBase;
}>;

/** 从最终结构 slot 构造双轴 exact proposal */
export const exactLayoutProposal = (slot: LayoutRect): LayoutProposal => ({
  x: { kind: LayoutAxisProposalKind.Exact, value: slot.width },
  y: { kind: LayoutAxisProposalKind.Exact, value: slot.height },
});

const MINIMUM_LAYOUT_PROPOSAL: LayoutProposal = {
  x: { kind: LayoutAxisProposalKind.Intrinsic, mode: LayoutIntrinsicMode.Minimum },
  y: { kind: LayoutAxisProposalKind.Intrinsic, mode: LayoutIntrinsicMode.Minimum },
};

/** 构造双轴 minimum 或 natural intrinsic proposal */
export const intrinsicLayoutProposal = (mode: LayoutIntrinsicMode): LayoutProposal =>
  mode === LayoutIntrinsicMode.Minimum ? MINIMUM_LAYOUT_PROPOSAL : naturalLayoutProposal;

/** 执行一次必须成功的 child probe，并保留 Core failure occurrence */
export const requiredLayoutProbe = (
  context: CompositeCompileContext,
  handle: LayoutProbeChild,
  proposal: LayoutProposal,
): LayoutChildResult => {
  const probe = context.layoutChild(handle, proposal);
  if (probe.kind === LayoutChildProbeKind.Failed) return context.raise(probe.failure);
  return probe.result;
};

/** 取得 child 的 minimum / natural 双轴结构 contribution */
export const measureLayoutChild = (
  context: CompositeCompileContext,
  handle: LayoutProbeChild,
): MeasuredLayoutChild => ({
  minimum: requiredLayoutProbe(context, handle, intrinsicLayoutProposal(LayoutIntrinsicMode.Minimum)),
  natural: requiredLayoutProbe(context, handle, intrinsicLayoutProposal(LayoutIntrinsicMode.Natural)),
});

/** 以最终 slot 完成 child exact probe、平移与共享 artifact 构造 */
export const placeLayoutChild = (
  input: Readonly<{
    context: CompositeCompileContext;
    handle: LayoutProbeChild;
    slotBounds: LayoutRect;
    key: string;
    sourceIndex: number;
    containerAllocation: LayoutRect;
    overflow: LayoutOverflow;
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
    containerAllocation: input.containerAllocation,
    overflow: input.overflow,
  });

  return {
    result,
    slotBounds: input.slotBounds,
    translation,
    baseArtifact,
  };
};

/** 按最终平移重放子项，保留各自的绘制身份 */
export const replayPlacedChildren = (
  context: CompositeCompileContext,
  children: ReadonlyArray<Pick<PlacedLayoutChild, 'result' | 'translation'>>,
): Array<CompositeCompileChild> =>
  children.map(child =>
    context.replay(child.result, {
      transforms: [{ kind: 'translate', x: child.translation.x, y: child.translation.y }],
    }),
  );

/** 将辅助内容追加在普通内容上方，两者使用同一容器裁剪 */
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

/** replay 已定位子项，并按 container overflow 建立布局 clip scope */
export const replayLayoutChildren = (
  context: CompositeCompileContext,
  children: ReadonlyArray<Pick<PlacedLayoutChild, 'result' | 'translation'>>,
  allocation: LayoutRect,
  overflow: LayoutOverflow,
): CompositeCompileChild => createLayoutScope(context, replayPlacedChildren(context, children), allocation, overflow);
