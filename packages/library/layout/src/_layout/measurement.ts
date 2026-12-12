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
import type { LayoutAlignmentWithBaseline } from './constants';
import { LayoutAxisSizeKind } from './constants';
import { compensatedLayoutSum, layoutEpsilon } from './distribution';
import type { InputLayoutAxisSizeResolution, LayoutInsets } from './geometry';
import { resolveLayoutAxisSize } from './geometry';
import type { PlacedLayoutChild } from './layout-session';
import type { IRLayoutAxisSize } from './schema';

/**
 * 创建单轴固有尺寸提案
 * @param mode 固有尺寸测量模式
 * @returns 单轴固有尺寸提案对象
 */
export const intrinsicAxisProposal = (mode: LayoutIntrinsicMode): LayoutAxisProposal => ({
  kind: LayoutAxisProposalKind.Intrinsic,
  mode,
});

/**
 * 创建单轴精确尺寸提案
 * @param value 精确分配的目标尺寸
 * @returns 单轴精确尺寸提案对象
 */
export const exactAxisProposal = (value: number): LayoutAxisProposal => ({
  kind: LayoutAxisProposalKind.Exact,
  value,
});

/**
 * 创建下限为 `0`、上限为指定值的单轴范围提案
 * @param max 允许的最大尺寸上限
 * @returns 单轴范围尺寸提案对象
 */
export const boundedAxisProposal = (max: number): LayoutAxisProposal => ({
  kind: LayoutAxisProposalKind.Range,
  min: 0,
  max,
});

/**
 * 按作者子项索引执行一次必须成功的布局探测，失败时通过编译上下文直接上报原始错误
 * @param context 当前复合组件的编译上下文
 * @param sourceIndex 子项在作者数组中的零基索引
 * @param proposal 传递给子项的双轴布局提案
 * @returns 子项在给定提案下的布局结果
 */
export const requiredSourceChildProbe = (
  context: CompositeCompileContext,
  sourceIndex: number,
  proposal: LayoutProposal,
): LayoutChildResult => {
  const probe = context.layoutChild(selectLayoutChild(context, sourceIndex), proposal);
  if (probe.kind === LayoutChildProbeKind.Failed) return context.raise(probe.failure);
  return probe.result;
};

/**
 * 计算在测量子内容之前即可确定的指定轴内容区域有限上限
 * @description 当该轴尺寸策略为固定值、填充策略，或父提案给出了精确值或有限上限时，可先确定容器分配尺寸并扣除对应方向的内边距（不小于 `0`）；否则返回 `undefined`
 * @param size 容器在水平与垂直双轴上的尺寸策略
 * @param axis 要计算内容上限的物理轴
 * @param proposal 父布局传入的当前轴尺寸提案
 * @param padding 容器的四边内边距
 * @returns 可确定的内容区域有限上限，无法提前确定时返回 `undefined`
 */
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

/**
 * 查找子项在指定轴上的对齐参考线局部坐标，缺失时退回至分配边界的对应边缘
 * @description 当子项未提供目标参考线时，首行基线退回至分配边界起点，末行基线退回至分配边界终点
 * @param result 子项的布局结果
 * @param dimension 参考线所属的物理轴方向
 * @param name 要查找的内置对齐参考线名称
 * @returns 参考线或退回边缘的局部坐标，以及 `real` 标记表示是否为子项显式提供的参考线
 */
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

/**
 * 读取子项对齐参考线相对于自身槽位起点的偏移量并限制在槽位范围内
 * @description 当子项未提供目标参考线时，首行基线返回 `0`，末行基线返回对应轴槽位尺寸，且 `real` 为 `false`
 * @param result 子项的布局结果
 * @param axis 参考线所属的物理轴方向
 * @param name 要读取的内置对齐参考线名称
 * @returns 钳制到槽位尺寸范围内的相对偏移量，以及 `real` 标记表示是否来自真实参考线
 */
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

/** 计算放置后纵轴对齐参考线坐标所需的最小子项信息 */
type PlacedGuideTarget = Pick<PlacedLayoutChild, 'result'> & {
  translation: Pick<PlacedLayoutChild['translation'], 'y'>;
};

/**
 * 计算子项应用垂直平移后的纵轴对齐参考线在容器坐标系中的位置
 * @param placed 包含子项布局结果与垂直平移量的已定位目标
 * @param name 要读取的内置对齐参考线名称
 * @returns 转换到容器坐标系后的纵轴坐标，以及 `real` 标记表示是否来自真实参考线
 */
export const placedGuideCoordinate = (
  placed: PlacedGuideTarget,
  name: BuiltinLayoutAlignmentGuideName,
): { coordinate: number; real: boolean } => {
  const found = findAlignmentGuidePosition(placed.result, LayoutAlignmentGuideDimension.Y, name);

  return { coordinate: found.position + placed.translation.y, real: found.real };
};

/**
 * 从已定位的子项列表中解析容器对外暴露的纵轴基线坐标，并校验基线参与项是否对齐一致
 * @description 若存在采用该基线对齐的参与项，按作者索引排序后优先以首个具备真实参考线的参与项为基准，验证全部参与项均落在相对容差内；若无显式参与项，则依次采用遍历顺序中首个真实参考线，否则退回至首项的对应边缘坐标
 * @param traversal 按容器遍历顺序排列的非空已定位子项列表
 * @param name 要解析的内置基线名称
 * @param layout 当前所属容器类型，用于构造错误消息
 * @returns 容器坐标系下对外暴露的纵轴基线坐标
 * @throws {RetikzLayoutError} 当显式参与该基线对齐的子项未对齐到同一坐标时抛出 `RetikzLayoutErrorCode.PipelineInvariant`
 */
export const resolveOutgoingPlacedGuide = (
  traversal: ReadonlyArray<PlacedGuideTarget & { sourceIndex: number; alignment: LayoutAlignmentWithBaseline }>,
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

/**
 * 按作者子项索引向编译器查询子项在指定单轴上的尺寸贡献
 * @param context 当前复合组件的编译上下文
 * @param sourceIndex 子项在作者数组中的零基索引
 * @param proposal 传递给子项的双轴布局提案
 * @param axis 要查询的水平或垂直轴
 * @returns 子项在请求轴上的尺寸贡献值
 * @throws {RetikzLayoutError} 当编译器返回的结果轴与请求轴不一致时抛出 `RetikzLayoutErrorCode.GeometryInvalid`
 */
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

/**
 * 在无需测量子内容贡献的情况下，尝试直接求解容器在单条轴上的确定分配尺寸
 * @description 当尺寸策略为内容驱动且父提案不是精确尺寸时无法提前确定，返回 `undefined`
 * @param input 轴方向、作者尺寸策略与父布局提案
 * @returns 可提前确定的单轴分配尺寸，需要依赖子内容测量时返回 `undefined`
 */
export const resolveKnownLayoutAxisSize = (
  input: Omit<InputLayoutAxisSizeResolution, 'minimumContribution' | 'naturalContribution'>,
): number | undefined => {
  if (input.policy.kind === 'content' && input.proposal.kind !== 'exact') return undefined;
  return resolveLayoutAxisSize({ ...input, minimumContribution: 0, naturalContribution: 0 }).allocationSize;
};

/**
 * 根据编译上下文当前请求的求值轴，将已求得的宽高封装为复合组件尺寸贡献结果
 * @param context 当前复合组件的编译上下文
 * @param width 已求得的容器水平分配宽度
 * @param height 已求得的容器垂直分配高度
 * @returns 匹配当前求值轴（单轴或双轴）的尺寸贡献结果
 */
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

/**
 * 在尺寸贡献求值阶段，若请求轴的尺寸已可脱离内容直接确定，则提前返回贡献结果
 * @param context 当前复合组件的编译上下文
 * @param size 容器在水平与垂直双轴上的尺寸策略
 * @returns 可提前确定的尺寸贡献结果；若当前不是贡献求值阶段或仍需测量子内容，则返回 `undefined`
 */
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
