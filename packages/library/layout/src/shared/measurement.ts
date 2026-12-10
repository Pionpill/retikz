import type {
  CompositeCompileContext,
  CompositeContributionResult,
  LayoutAxisProposal,
  LayoutChildResult,
  LayoutIntrinsicMode,
  LayoutProposal,
} from '@retikz/core';
import {
  BuiltinLayoutAlignmentGuideName,
  LayoutAlignmentGuideDimension,
  LayoutAxisProposalKind,
  LayoutChildProbeKind,
} from '@retikz/core';

import { RetikzLayoutError, RetikzLayoutErrorCode } from '../errors';
import { selectLayoutChild } from '../guides/context';
import type { LayoutAlignment } from './constants';
import { LayoutAxisSizeKind } from './constants';
import { compensatedLayoutSum, layoutEpsilon } from './distribution';
import type { InputLayoutAxisSizeResolution, LayoutInsets } from './geometry';
import { resolveLayoutAxisSize } from './geometry';
import type { PlacedLayoutChild } from './layout-session';
import type { IRLayoutAxisSize } from './schema';

/** 创建 intrinsic 单轴 proposal */
export const intrinsicAxisProposal = (mode: LayoutIntrinsicMode): LayoutAxisProposal => ({
  kind: LayoutAxisProposalKind.Intrinsic,
  mode,
});

/** 创建 exact 单轴 proposal */
export const exactAxisProposal = (value: number): LayoutAxisProposal => ({
  kind: LayoutAxisProposalKind.Exact,
  value,
});

/** 创建从零开始的有限 range 单轴 proposal */
export const boundedAxisProposal = (max: number): LayoutAxisProposal => ({
  kind: LayoutAxisProposalKind.Range,
  min: 0,
  max,
});

/** 执行一次必需的 source child probe，并在失败时保留 Core occurrence 提升错误 */
export const requiredSourceChildProbe = (
  context: CompositeCompileContext,
  sourceIndex: number,
  proposal: LayoutProposal,
): LayoutChildResult => {
  const probe = context.layoutChild(selectLayoutChild(context, sourceIndex), proposal);
  if (probe.kind === LayoutChildProbeKind.Failed) return context.raise(probe.failure);
  return probe.result;
};

/** 计算指定轴在求 contribution 前可确定的有限 content-box 上限 */
export const finiteAxisContentLimitOf = (
  size: { x: IRLayoutAxisSize; y: IRLayoutAxisSize },
  axis: LayoutAlignmentGuideDimension,
  proposal: LayoutAxisProposal,
  padding: LayoutInsets,
): number | undefined => {
  const policy = size[axis];
  let allocation: number | undefined;
  if (policy.kind === LayoutAxisSizeKind.Fixed) {
    allocation = policy.value;
  } else if (policy.kind === LayoutAxisSizeKind.Fill || proposal.kind === LayoutAxisProposalKind.Exact) {
    allocation = resolveLayoutAxisSize({
      axis,
      policy,
      proposal,
      minimumContribution: 0,
      naturalContribution: 0,
    }).allocationSize;
  } else if (proposal.kind === LayoutAxisProposalKind.Range && proposal.max !== undefined) {
    allocation = resolveLayoutAxisSize({
      axis,
      policy,
      proposal: exactAxisProposal(proposal.max),
      minimumContribution: 0,
      naturalContribution: 0,
    }).allocationSize;
  }

  if (allocation === undefined) return undefined;

  const paddingSize =
    axis === 'x'
      ? compensatedLayoutSum([padding.left, padding.right])
      : compensatedLayoutSum([padding.top, padding.bottom]);

  return Math.max(0, allocation - paddingSize);
};

/** 查找 child 的指定 alignment guide 或 allocation edge 局部坐标 */
export const findAlignmentGuidePosition = (
  result: LayoutChildResult,
  dimension: LayoutAlignmentGuideDimension,
  name: BuiltinLayoutAlignmentGuideName,
): { position: number; real: boolean } => {
  const guide = result.alignmentGuides?.find(value => value.dimension === dimension && value.name === name);
  if (guide !== undefined) return { position: guide.position, real: true };

  const start = dimension === 'x' ? result.allocationBounds.x : result.allocationBounds.y;
  const size = dimension === 'x' ? result.allocationBounds.width : result.allocationBounds.height;

  return {
    position: name === BuiltinLayoutAlignmentGuideName.FirstBaseline ? start : start + size,
    real: false,
  };
};

/** 读取 child guide 相对结构 slot 起点的钳制 offset */
export const structuralGuideOffsetOf = (
  result: LayoutChildResult,
  axis: LayoutAlignmentGuideDimension,
  name: BuiltinLayoutAlignmentGuideName,
): { offset: number; real: boolean } => {
  const guide = result.alignmentGuides?.find(value => value.dimension === axis && value.name === name);
  const slotSize = axis === 'x' ? result.slotSize.width : result.slotSize.height;
  if (guide === undefined) {
    return { offset: name === BuiltinLayoutAlignmentGuideName.FirstBaseline ? 0 : slotSize, real: false };
  }

  const start = axis === 'x' ? result.allocationBounds.x : result.allocationBounds.y;

  return {
    offset: Math.min(Math.max(guide.position - start, 0), slotSize),
    real: true,
  };
};

type PlacedGuideTarget = Pick<PlacedLayoutChild, 'result'> & {
  translation: Pick<PlacedLayoutChild['translation'], 'y'>;
};

/** 读取 placement translation 后的真实纵轴 guide 或 allocation edge 坐标 */
export const placedGuideCoordinate = (
  placed: PlacedGuideTarget,
  name: BuiltinLayoutAlignmentGuideName,
): { coordinate: number; real: boolean } => {
  const found = findAlignmentGuidePosition(placed.result, LayoutAlignmentGuideDimension.Y, name);

  return { coordinate: found.position + placed.translation.y, real: found.real };
};

/** 从已 placement 的候选列表解析稳定 outgoing baseline 坐标并验证参与者对齐 */
export const resolveOutgoingPlacedGuide = (
  traversal: ReadonlyArray<PlacedGuideTarget & { sourceIndex: number; alignment: LayoutAlignment }>,
  name: BuiltinLayoutAlignmentGuideName,
  layout: 'flex' | 'grid',
): number => {
  const participants = traversal
    .filter(placed => placed.alignment === name)
    .sort((first, second) => first.sourceIndex - second.sourceIndex);
  if (participants.length > 0) {
    const candidates = participants.map(placed => ({ placed, ...placedGuideCoordinate(placed, name) }));
    const canonical = candidates.find(candidate => candidate.real) ?? candidates[0];

    for (const candidate of candidates) {
      if (
        Math.abs(candidate.coordinate - canonical.coordinate) >
        layoutEpsilon(candidate.coordinate, canonical.coordinate)
      ) {
        const label = layout === 'flex' ? 'FlexLayout' : 'GridLayout';
        throw new RetikzLayoutError({
          code: RetikzLayoutErrorCode.PipelineInvariant,
          message: `${label} ${name} participants did not resolve to one aligned coordinate`,
          details: { layout, name, phase: 'alignment' },
        });
      }
    }

    return canonical.coordinate;
  }

  const real = traversal.map(placed => placedGuideCoordinate(placed, name)).find(candidate => candidate.real);
  if (real !== undefined) return real.coordinate;

  return placedGuideCoordinate(traversal[0], name).coordinate;
};

/** 只查询当前 solver 需要的单轴槽位贡献 */
export const measureLayoutAxis = (
  context: CompositeCompileContext,
  sourceIndex: number,
  proposal: LayoutProposal,
  axis: LayoutAlignmentGuideDimension,
): number => {
  const probe = context.measureChild(selectLayoutChild(context, sourceIndex), proposal, axis);
  if (probe.kind === 'failed') return context.raise(probe.failure);
  if (axis === 'x' && probe.result.axis === 'x') return probe.result.width;
  if (axis === 'y' && probe.result.axis === 'y') return probe.result.height;
  throw new RetikzLayoutError({
    code: RetikzLayoutErrorCode.GeometryInvalid,
    message: 'Expected a single-axis contribution matching the requested axis',
    details: { actualAxis: probe.result.axis, axis },
  });
};

/** 只在尺寸与内容贡献无关时调用已有尺寸求解器 */
export const resolveKnownLayoutAxisSize = (
  input: Omit<InputLayoutAxisSizeResolution, 'minimumContribution' | 'naturalContribution'>,
): number | undefined => {
  if (input.policy.kind === 'content' && input.proposal.kind !== 'exact') return undefined;
  return resolveLayoutAxisSize({ ...input, minimumContribution: 0, naturalContribution: 0 }).allocationSize;
};

/** 只返回所需的已求得 allocation 轴 */
export const createLayoutContributionResult = (
  context: CompositeCompileContext,
  width: number,
  height: number,
): CompositeContributionResult => ({
  kind: 'contribution',
  contribution:
    context.evaluation.kind === 'contribution' && context.evaluation.axis === 'x'
      ? { axis: 'x', width }
      : context.evaluation.kind === 'contribution' && context.evaluation.axis === 'y'
        ? { axis: 'y', height }
        : { axis: 'both', width, height },
});

/** 尺寸规则已足够决定请求时，在同一 pipeline 内提前结束 */
export const resolveKnownLayoutContribution = (
  context: CompositeCompileContext,
  size: { x: IRLayoutAxisSize; y: IRLayoutAxisSize },
): CompositeContributionResult | undefined => {
  if (context.evaluation.kind !== 'contribution') return undefined;
  const axis = context.evaluation.axis;
  const width =
    axis === 'y' ? undefined : resolveKnownLayoutAxisSize({ axis: 'x', policy: size.x, proposal: context.proposal.x });
  const height =
    axis === 'x' ? undefined : resolveKnownLayoutAxisSize({ axis: 'y', policy: size.y, proposal: context.proposal.y });
  if (axis === 'x' && width !== undefined) return { kind: 'contribution', contribution: { axis, width } };
  if (axis === 'y' && height !== undefined) return { kind: 'contribution', contribution: { axis, height } };
  if (axis === 'both' && width !== undefined && height !== undefined)
    return { kind: 'contribution', contribution: { axis, width, height } };
  return undefined;
};
