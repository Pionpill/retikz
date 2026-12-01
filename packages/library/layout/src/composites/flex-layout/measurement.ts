import type { LayoutAxisProposal, LayoutChildResult, CompositeCompileContext, LayoutProposal } from '@retikz/core';
import {
  BuiltinLayoutAlignmentGuideName,
  LayoutAxisProposalKind,
  LayoutChildProbeKind,
  LayoutIntrinsicMode,
} from '@retikz/core';

import type { CanonicalFlexLayout } from '../../resolve/flex-layout';
import type { LayoutInsets } from '../internal';
import { compensatedLayoutSum, resolveLayoutAxisSize } from '../internal';
import { LayoutAxisSizeKind } from '../shared';
import { FlexLayoutDirection } from './constants';
import type { PhysicalAxis } from './layout-state';

/** 从无原点 slot 读取指定物理轴尺寸 */
export const slotSizeOn = (result: LayoutChildResult, axis: PhysicalAxis): number =>
  axis === 'x' ? result.slotSize.width : result.slotSize.height;

/** 从 allocation bounds 读取指定物理轴起点 */
export const allocationStartOn = (result: LayoutChildResult, axis: PhysicalAxis): number =>
  axis === 'x' ? result.allocationBounds.x : result.allocationBounds.y;

/** 把 main/cross 单轴 proposal 映射回 Core 物理双轴 proposal */
export const physicalProposal = (
  mainAxis: PhysicalAxis,
  main: LayoutAxisProposal,
  cross: LayoutAxisProposal,
): LayoutProposal => (mainAxis === 'x' ? { x: main, y: cross } : { x: cross, y: main });

/** 创建 intrinsic 单轴 proposal */
export const intrinsicProposal = (mode: 'minimum' | 'natural'): LayoutAxisProposal => ({
  kind: LayoutAxisProposalKind.Intrinsic,
  mode: mode === 'minimum' ? LayoutIntrinsicMode.Minimum : LayoutIntrinsicMode.Natural,
});

/** 创建 exact 单轴 proposal */
export const exactProposal = (value: number): LayoutAxisProposal => ({ kind: LayoutAxisProposalKind.Exact, value });

/** 读取方向语义下的 main-start 与 main-end margin */
export const mainMarginsOf = (
  margin: LayoutInsets,
  direction: CanonicalFlexLayout['direction'],
): Readonly<{ start: number; end: number }> => {
  if (direction === FlexLayoutDirection.Row) return { start: margin.left, end: margin.right };
  if (direction === FlexLayoutDirection.RowReverse) return { start: margin.right, end: margin.left };
  if (direction === FlexLayoutDirection.Column) return { start: margin.top, end: margin.bottom };

  return { start: margin.bottom, end: margin.top };
};

/** 执行一次必需的 child probe，并在失败时保留 Core occurrence 提升错误 */
export const requiredProbe = (
  context: CompositeCompileContext,
  sourceIndex: number,
  proposal: LayoutProposal,
): LayoutChildResult => {
  const probe = context.layoutChild(context.selectSourceChild(['children', sourceIndex, 'child']), proposal);
  if (probe.kind === LayoutChildProbeKind.Failed) return context.raise(probe.failure);
  return probe.result;
};

/** 计算当前 cross policy 可确定的有限 content-box 上限 */
export const finiteCrossLimitOf = (
  node: CanonicalFlexLayout,
  crossAxis: PhysicalAxis,
  crossProposal: LayoutAxisProposal,
  padding: LayoutInsets,
): number | undefined => {
  const policy = node.size[crossAxis];
  let allocation: number | undefined;
  if (policy.kind === LayoutAxisSizeKind.Fixed) {
    allocation = policy.value;
  } else if (policy.kind === LayoutAxisSizeKind.Fill) {
    allocation = resolveLayoutAxisSize({
      axis: crossAxis,
      policy,
      proposal: crossProposal,
      minimumContribution: 0,
      naturalContribution: 0,
    }).allocationSize;
  } else if (crossProposal.kind === LayoutAxisProposalKind.Exact) {
    allocation = resolveLayoutAxisSize({
      axis: crossAxis,
      policy,
      proposal: crossProposal,
      minimumContribution: 0,
      naturalContribution: 0,
    }).allocationSize;
  } else if (crossProposal.kind === LayoutAxisProposalKind.Range && crossProposal.max !== undefined) {
    allocation = resolveLayoutAxisSize({
      axis: crossAxis,
      policy,
      proposal: exactProposal(crossProposal.max),
      minimumContribution: 0,
      naturalContribution: 0,
    }).allocationSize;
  }

  if (allocation === undefined) return undefined;

  const paddingSize =
    crossAxis === 'x'
      ? compensatedLayoutSum([padding.left, padding.right])
      : compensatedLayoutSum([padding.top, padding.bottom]);

  return Math.max(0, allocation - paddingSize);
};

/** 读取 cross 轴最终可确定的 content-box 尺寸 */
export const definiteCrossSizeOf = (
  node: CanonicalFlexLayout,
  crossAxis: PhysicalAxis,
  crossProposal: LayoutAxisProposal,
  finiteCrossLimit: number | undefined,
): number | undefined => {
  if (finiteCrossLimit === undefined) return undefined;

  const policy = node.size[crossAxis];
  if (policy.kind === LayoutAxisSizeKind.Fixed || policy.kind === LayoutAxisSizeKind.Fill) return finiteCrossLimit;
  if (crossProposal.kind === LayoutAxisProposalKind.Exact) return finiteCrossLimit;

  return crossProposal.kind === LayoutAxisProposalKind.Range && crossProposal.max === crossProposal.min
    ? finiteCrossLimit
    : undefined;
};

/** 按 proposal 矩阵构造 child basis 阶段的 cross proposal */
export const basisCrossProposal = (
  finiteCrossLimit: number | undefined,
  definiteCrossSize: number | undefined,
): LayoutAxisProposal =>
  definiteCrossSize !== undefined
    ? exactProposal(definiteCrossSize)
    : finiteCrossLimit === undefined
      ? intrinsicProposal('natural')
      : { kind: LayoutAxisProposalKind.Range, min: 0, max: finiteCrossLimit };

/** 读取 child guide 相对结构 slot 起点的稳定 offset */
export const structuralGuideOffset = (
  result: LayoutChildResult,
  axis: PhysicalAxis,
  name: 'first-baseline' | 'last-baseline',
): Readonly<{ offset: number; real: boolean }> => {
  const guide = result.alignmentGuides?.find(value => value.dimension === axis && value.name === name);
  const slotSize = slotSizeOn(result, axis);
  if (guide === undefined)
    return { offset: name === BuiltinLayoutAlignmentGuideName.FirstBaseline ? 0 : slotSize, real: false };

  return {
    offset: Math.min(Math.max(guide.position - allocationStartOn(result, axis), 0), slotSize),
    real: true,
  };
};

/** 读取方向对应的 main/cross 物理轴 */
export const axesOf = (
  direction: CanonicalFlexLayout['direction'],
): Readonly<{ main: PhysicalAxis; cross: PhysicalAxis }> =>
  direction === FlexLayoutDirection.Row || direction === FlexLayoutDirection.RowReverse
    ? { main: 'x', cross: 'y' }
    : { main: 'y', cross: 'x' };

/** 读取 cross 物理轴的 leading 与 trailing margin */
export const crossMarginsOf = (
  margin: LayoutInsets,
  crossAxis: PhysicalAxis,
): Readonly<{ start: number; end: number }> =>
  crossAxis === 'x' ? { start: margin.left, end: margin.right } : { start: margin.top, end: margin.bottom };

/** 判断 main traversal 是否沿物理轴反向 */
export const isMainReverse = (direction: CanonicalFlexLayout['direction']): boolean =>
  direction === FlexLayoutDirection.RowReverse || direction === FlexLayoutDirection.ColumnReverse;
