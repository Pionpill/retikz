import { RetikzTableError } from '../../error';
import { TableTrackSizeKind } from '../../schemas';
import { deepFreeze } from '../../shared';
import { collectTableTrackContributions, computeTableTracks } from './track-computation';
import type { CanonicalTableTrackSize, TableTrackContribution } from './types';

/** 单个跨轨道单元格在单一规范轴上的外部尺寸要求 */
type TableSpanConstraint = Readonly<{
  /** 可选的单元格语义标识 */
  cellId?: string;
  /** 跨度起始规范轨道下标 */
  startIndex: number;
  /** 连续覆盖的规范轨道数量 */
  length: number;
  /** 含单元格内边距的有限非负外部尺寸要求 */
  requiredOuterSize: number;
}>;

/** 跨轨道尺寸贡献传播输入 */
type InputTableSpanContributions = Readonly<{
  /** 与规范轨道同序的已解析轨道尺寸 */
  tracks: ReadonlyArray<CanonicalTableTrackSize>;
  /** 单轨道单元格产生的数值尺寸贡献 */
  contributions: ReadonlyArray<TableTrackContribution>;
  /** 跨轨道单元格的轴向尺寸约束 */
  constraints: ReadonlyArray<TableSpanConstraint>;
  /** 相邻轨道间的有限非负间距 */
  gap: number;
}>;

/** 跨轨道单元格未能被轨道自然尺寸吸收的剩余外部尺寸 */
type TableSpanUnmetSize = Readonly<{
  /** 可选的单元格语义标识 */
  cellId?: string;
  /** 有限非负未满足尺寸 */
  size: number;
}>;

/** 跨轨道尺寸贡献传播结果 */
type TableSpanContributionResult = Readonly<{
  /** 与规范轨道同序且每轨一项的尺寸贡献 */
  contributions: ReadonlyArray<TableTrackContribution>;
  /** 按规范约束顺序记录的各单元格未满足尺寸 */
  unmet: ReadonlyArray<TableSpanUnmetSize>;
}>;

/** 跨轨道自然尺寸增长阶段中的单轨道候选 */
type SpanGrowthCandidate = Readonly<{
  /** 规范轨道下标 */
  index: number;
  /** 自然尺寸增长上限 */
  limit: number;
  /** 弹性增长阶段使用的正权重；非弹性轨道为 0 */
  weight: number;
}>;

const assertFiniteNonnegative = (value: number, name: string): void => {
  if (!Number.isFinite(value) || value < 0) {
    throw new RetikzTableError(`table: ${name} must be a finite nonnegative number`);
  }
};

const assertConstraint = (constraint: TableSpanConstraint, trackCount: number): void => {
  const label = constraint.cellId ?? `${constraint.startIndex}:${constraint.length}`;
  if (!Number.isInteger(constraint.startIndex) || constraint.startIndex < 0) {
    throw new RetikzTableError(`table: span Cell "${label}" startIndex must be a nonnegative integer`);
  }

  if (!Number.isInteger(constraint.length) || constraint.length <= 0) {
    throw new RetikzTableError(`table: span Cell "${label}" length must be a positive integer`);
  }

  if (constraint.startIndex + constraint.length > trackCount) {
    throw new RetikzTableError(`table: span Cell "${label}" range exceeds ${trackCount} tracks`);
  }

  assertFiniteNonnegative(constraint.requiredOuterSize, `span Cell "${label}" requiredOuterSize`);
};

/** 按跨度长度、起始下标与单元格标识确定跨度约束的处理顺序 */
const compareConstraint = (a: TableSpanConstraint, b: TableSpanConstraint): number => {
  if (a.length !== b.length) return a.length - b.length;
  if (a.startIndex !== b.startIndex) return a.startIndex - b.startIndex;
  return (a.cellId ?? '').localeCompare(b.cellId ?? '');
};

/** 将已解析轨道分类为不可增长、等额增长或按权重弹性增长候选 */
const growthCandidateOf = (track: CanonicalTableTrackSize, index: number): SpanGrowthCandidate | undefined => {
  switch (track.kind) {
    case TableTrackSizeKind.Fixed:
      return undefined;
    case TableTrackSizeKind.Auto:
      return { index, limit: Number.POSITIVE_INFINITY, weight: 0 };
    case TableTrackSizeKind.Fraction:
      return { index, limit: Number.POSITIVE_INFINITY, weight: track.weight };
    case TableTrackSizeKind.Minmax:
      if (track.max.kind === TableTrackSizeKind.Fraction) {
        return { index, limit: Number.POSITIVE_INFINITY, weight: track.max.weight };
      }

      if (track.min.kind === TableTrackSizeKind.Fixed && track.max.kind === TableTrackSizeKind.Fixed) {
        return { index, limit: Math.max(track.min.value, track.max.value), weight: 0 };
      }

      return { index, limit: Number.POSITIVE_INFINITY, weight: 0 };
  }
};

/** 等额增长非弹性轨道自然尺寸，返回交由弹性阶段继续吸收的剩余差额 */
const growEqualNaturalSizes = (
  contributionSizes: Array<number>,
  naturalSizes: Array<number>,
  candidates: ReadonlyArray<SpanGrowthCandidate>,
  deficit: number,
): number => {
  let remaining = deficit;
  let active = candidates.filter(
    candidate => candidate.weight === 0 && candidate.limit > naturalSizes[candidate.index],
  );

  while (remaining > 0 && active.length > 0) {
    const share = remaining / active.length;
    let consumed = 0;
    active.forEach(candidate => {
      const current = naturalSizes[candidate.index];
      const next = Math.min(candidate.limit, current + share);
      if (next > current) {
        naturalSizes[candidate.index] = next;
        contributionSizes[candidate.index] = next;
        consumed += next - current;
      }
    });

    if (!(consumed > 0)) {
      for (let activeIndex = active.length - 1; activeIndex >= 0; activeIndex -= 1) {
        const candidate = active[activeIndex];
        const current = naturalSizes[candidate.index];
        const next = Math.min(candidate.limit, current + remaining);
        if (next > current) {
          naturalSizes[candidate.index] = next;
          contributionSizes[candidate.index] = next;
          consumed = next - current;
          break;
        }
      }
    }

    if (!(consumed > 0)) return 0;

    remaining = Math.max(0, remaining - consumed);
    active = active.filter(candidate => candidate.limit > naturalSizes[candidate.index]);
  }

  return remaining;
};

/** 按归一化正权重增长弹性轨道自然尺寸，浮点不可表示的极小余量视为已耗尽 */
const growFlexibleNaturalSizes = (
  contributionSizes: Array<number>,
  naturalSizes: Array<number>,
  candidates: ReadonlyArray<SpanGrowthCandidate>,
  deficit: number,
): number => {
  const active = candidates.filter(candidate => candidate.weight > 0);
  if (active.length === 0 || !(deficit > 0)) return deficit;

  const maxWeight = Math.max(...active.map(candidate => candidate.weight));
  const normalizedWeights = active.map(candidate => candidate.weight / maxWeight);
  const totalWeight = normalizedWeights.reduce((total, weight) => total + weight, 0);
  let remaining = deficit;

  while (remaining > 0) {
    let consumed = 0;
    active.forEach((candidate, activeIndex) => {
      const current = naturalSizes[candidate.index];
      const growth =
        activeIndex === active.length - 1
          ? remaining - consumed
          : (remaining / totalWeight) * normalizedWeights[activeIndex];
      const next = current + growth;
      if (next > current) {
        naturalSizes[candidate.index] = next;
        contributionSizes[candidate.index] = next;
        consumed += next - current;
      }
    });

    if (!(consumed > 0)) {
      for (let activeIndex = active.length - 1; activeIndex >= 0; activeIndex -= 1) {
        const candidate = active[activeIndex];
        const current = naturalSizes[candidate.index];
        const next = current + remaining;
        if (next > current) {
          naturalSizes[candidate.index] = next;
          contributionSizes[candidate.index] = next;
          consumed = next - current;
          break;
        }
      }
    }

    if (!(consumed > 0)) return 0;

    remaining = Math.max(0, remaining - consumed);
  }

  return 0;
};

/**
 * 将跨轨道单元格的外部尺寸要求传播为逐轨道尺寸贡献
 *
 * @param input 规范轨道尺寸、单轨道贡献、跨轨道约束与轨道间距
 * @returns 已冻结的逐轨道贡献与各跨轨道单元格未满足尺寸
 * @throws {RetikzTableError} 当跨度下标、长度、范围或外部尺寸非法时抛出
 */
export const computeTableSpanContributions = (input: InputTableSpanContributions): TableSpanContributionResult => {
  const contributionSizes = [...collectTableTrackContributions(input.tracks.length, input.contributions)];

  input.constraints.forEach(constraint => assertConstraint(constraint, input.tracks.length));
  const constraints = [...input.constraints].sort(compareConstraint);
  const unmet: Array<TableSpanUnmetSize> = [];

  constraints.forEach(constraint => {
    const naturalSizes = [
      ...computeTableTracks({
        tracks: input.tracks,
        contributions: contributionSizes.map((size, trackIndex) => ({ trackIndex, size })),
        gap: input.gap,
      }),
    ];
    const endIndex = constraint.startIndex + constraint.length;
    const covered =
      naturalSizes.slice(constraint.startIndex, endIndex).reduce((total, size) => total + size, 0) +
      (constraint.length - 1) * input.gap;
    let remaining = Math.max(0, constraint.requiredOuterSize - covered);
    const candidates = input.tracks.slice(constraint.startIndex, endIndex).flatMap((track, localIndex) => {
      const candidate = growthCandidateOf(track, constraint.startIndex + localIndex);
      return candidate === undefined ? [] : [candidate];
    });

    remaining = growEqualNaturalSizes(contributionSizes, naturalSizes, candidates, remaining);
    remaining = growFlexibleNaturalSizes(contributionSizes, naturalSizes, candidates, remaining);
    unmet.push({
      ...(constraint.cellId === undefined ? {} : { cellId: constraint.cellId }),
      size: remaining,
    });
  });

  return deepFreeze({
    contributions: contributionSizes.map((size, trackIndex) => ({ trackIndex, size })),
    unmet,
  });
};
