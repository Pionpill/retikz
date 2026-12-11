import { RetikzTableError } from '../../error';
import { TableTrackSizeKind } from '../../schemas';
import type { CanonicalTableTrackSize, InputTableTrackSizing } from './types';

const assertFiniteNonnegative = (value: number, name: string): void => {
  if (!Number.isFinite(value) || value < 0)
    throw new RetikzTableError(`table: ${name} must be a finite nonnegative number`);
};

/** 单个轨道在受约束求解阶段的数值状态 */
type TrackState = Readonly<{
  /** 不可被可用空间压缩的基础尺寸 */
  base: number;
  /** 非弹性增长上限；弹性轨道为正无穷 */
  growthLimit: number;
  /** 弹性分配权重；0 表示非弹性轨道 */
  flexFactor: number;
}>;

/**
 * 归并逐轨道测量尺寸贡献并校验下标与数值合法性
 *
 * @param trackCount 规范轨道总数
 * @param contributions 待归并的轨道尺寸贡献列表
 * @returns 与轨道同序的逐轨道最大贡献数组
 * @throws {RetikzTableError} 当轨道下标越界或贡献尺寸非有限非负值时抛出
 */
export const collectTableTrackContributions = (
  trackCount: number,
  contributions: InputTableTrackSizing['contributions'],
): ReadonlyArray<number> => {
  const sizes = Array.from({ length: trackCount }, () => 0);

  for (const contribution of contributions) {
    if (
      !Number.isInteger(contribution.trackIndex) ||
      contribution.trackIndex < 0 ||
      contribution.trackIndex >= trackCount
    ) {
      throw new RetikzTableError(
        `table: contribution trackIndex ${String(contribution.trackIndex)} is out of range for ${trackCount} tracks`,
      );
    }

    assertFiniteNonnegative(contribution.size, `contribution size at track ${contribution.trackIndex}`);
    sizes[contribution.trackIndex] = Math.max(sizes[contribution.trackIndex], contribution.size);
  }

  return sizes;
};

const unconstrainedSizeOf = (track: CanonicalTableTrackSize, contribution: number): number => {
  switch (track.kind) {
    case TableTrackSizeKind.Fixed:
      return track.value;
    case TableTrackSizeKind.Auto:
    case TableTrackSizeKind.Fraction:
      return contribution;
    case TableTrackSizeKind.Minmax: {
      const minimum = track.min.kind === TableTrackSizeKind.Fixed ? track.min.value : contribution;
      if (track.max.kind === TableTrackSizeKind.Fixed) {
        return track.min.kind === TableTrackSizeKind.Fixed
          ? Math.min(Math.max(contribution, minimum), Math.max(minimum, track.max.value))
          : contribution;
      }

      return track.min.kind === TableTrackSizeKind.Fixed ? Math.max(minimum, contribution) : contribution;
    }
  }
};

const constrainedStateOf = (track: CanonicalTableTrackSize, contribution: number): TrackState => {
  switch (track.kind) {
    case TableTrackSizeKind.Fixed:
      return { base: track.value, growthLimit: track.value, flexFactor: 0 };
    case TableTrackSizeKind.Auto:
      return { base: contribution, growthLimit: contribution, flexFactor: 0 };
    case TableTrackSizeKind.Fraction:
      return { base: 0, growthLimit: Number.POSITIVE_INFINITY, flexFactor: track.weight };
    case TableTrackSizeKind.Minmax: {
      const base = track.min.kind === TableTrackSizeKind.Fixed ? track.min.value : contribution;
      if (track.max.kind === TableTrackSizeKind.Fixed) {
        return { base, growthLimit: Math.max(base, track.max.value), flexFactor: 0 };
      }

      if (track.max.kind === TableTrackSizeKind.Auto) {
        return { base, growthLimit: Math.max(base, contribution), flexFactor: 0 };
      }

      return { base, growthLimit: Number.POSITIVE_INFINITY, flexFactor: track.max.weight };
    }
  }
};

/** 对非弹性有界轨道执行与顺序无关的等额注水增长，返回剩余未消耗空间 */
const growBoundedTracks = (
  sizes: Array<number>,
  states: ReadonlyArray<TrackState>,
  availableGrowth: number,
): number => {
  let remaining = availableGrowth;
  let active = states.flatMap((state, index) =>
    state.flexFactor === 0 && state.growthLimit > state.base ? [index] : [],
  );

  while (remaining > 0 && active.length > 0) {
    const share = remaining / active.length;
    let consumed = 0;
    active.forEach(index => {
      const current = sizes[index];
      const limit = states[index].growthLimit;
      const growth = Math.min(share, limit - current);
      const next = current + growth;
      if (next > current) {
        sizes[index] = next;
        consumed += next - current;
      }
    });

    if (!(consumed > 0)) {
      for (let activeIndex = active.length - 1; activeIndex >= 0; activeIndex -= 1) {
        const index = active[activeIndex];
        const current = sizes[index];
        const next = Math.min(states[index].growthLimit, current + remaining);
        if (next > current) {
          sizes[index] = next;
          consumed = next - current;
          break;
        }
      }
    }

    if (!(consumed > 0)) break;

    remaining = Math.max(0, remaining - consumed);
    active = active.filter(index => sizes[index] < states[index].growthLimit);
  }

  return remaining;
};

/** 按归一化正权重向弹性轨道分配剩余空间，并将浮点余量确定性地归入末条弹性轨道 */
const growFlexibleTracks = (sizes: Array<number>, states: ReadonlyArray<TrackState>, remaining: number): void => {
  if (!(remaining > 0)) return;

  const flexIndexes = states.flatMap((state, index) => (state.flexFactor > 0 ? [index] : []));
  if (flexIndexes.length === 0) return;

  const maxWeight = Math.max(...flexIndexes.map(index => states[index].flexFactor));
  const normalizedWeight = flexIndexes.map(index => states[index].flexFactor / maxWeight);
  const totalWeight = normalizedWeight.reduce((total, weight) => total + weight, 0);
  let distributed = 0;
  flexIndexes.forEach((index, flexIndex) => {
    const current = sizes[index];
    const growth =
      flexIndex === flexIndexes.length - 1
        ? remaining - distributed
        : (remaining / totalWeight) * normalizedWeight[flexIndex];
    const next = current + growth;
    if (next > current) {
      sizes[index] = next;
      distributed += next - current;
    }
  });
};

/**
 * 根据逐轨道内容贡献与可选轴向可用空间求解规范轨道最终尺寸
 *
 * @param input 规范轨道尺寸、内容贡献、轨道间距与可选可用空间
 * @returns 已冻结的逐轨道最终尺寸数组
 * @throws {RetikzTableError} 当可用空间或贡献参数非有限非负值时抛出
 */
export const computeTableTracks = (input: InputTableTrackSizing): ReadonlyArray<number> => {
  if (input.availableSize !== undefined) {
    assertFiniteNonnegative(input.availableSize, 'availableSize');
  }

  const contributions = collectTableTrackContributions(input.tracks.length, input.contributions);

  if (input.availableSize === undefined) {
    return Object.freeze(input.tracks.map((track, index) => unconstrainedSizeOf(track, contributions[index])));
  }

  const states = input.tracks.map((track, index) => constrainedStateOf(track, contributions[index]));
  const sizes = states.map(state => state.base);
  const trackSpace = Math.max(0, input.availableSize - Math.max(0, input.tracks.length - 1) * input.gap);
  const baseTotal = sizes.reduce((total, size) => total + size, 0);
  if (!(trackSpace > baseTotal)) return Object.freeze(sizes);

  const remaining = growBoundedTracks(sizes, states, trackSpace - baseTotal);
  growFlexibleTracks(sizes, states, remaining);

  return Object.freeze(sizes);
};
