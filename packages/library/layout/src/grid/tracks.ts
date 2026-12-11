import {
  LayoutDistribution,
  compensatedLayoutSum,
  distributeWeightedLayoutSizes,
  layoutEpsilon,
  resolveSpaceDistribution,
} from '../_layout';
import type { IRGridTrack } from './schema';

/** 同一 Grid track span 的 minimum 与 natural contribution */
export type GridTrackConstraint = {
  /** 受约束的首个轨道零基索引 */
  start: number;
  /** 共同承载此约束的连续轨道数 */
  span: number;
  /** 跨轨道内容要求的最小尺寸 */
  minimum: number;
  /** 跨轨道内容要求的自然尺寸 */
  natural: number;
};

/** Grid 单轴 intrinsic profiles 与最终物理分布 */
type SolvedGridTracks = {
  /** 每条轨道的最小内容尺寸，保持轨道顺序 */
  minimumProfile: Array<number>;
  /** 每条轨道的自然内容尺寸，保持轨道顺序 */
  naturalProfile: Array<number>;
  /** 空间分配后每条轨道的最终尺寸 */
  sizes: Array<number>;
  /** 第一条轨道之前的分布留白 */
  leading: number;
  /** 相邻轨道之间的最终间距，包含固定 gap */
  between: number;
};

/** 判断 track 是否参与 fraction 增长阶段 */
const isFractionGrowth = (track: IRGridTrack): boolean =>
  track.kind === 'fraction' || (track.kind === 'minmax' && track.max.kind === 'fraction');

/** 读取 track 的 fraction 权重，不参与时返回零 */
const fractionFactor = (track: IRGridTrack): number =>
  track.kind === 'fraction'
    ? track.factor
    : track.kind === 'minmax' && track.max.kind === 'fraction'
      ? track.max.factor
      : 0;

/** 读取 fixed max，并确保 runtime limit 不低于当前 base */
const hardMaximum = (track: IRGridTrack, current: number): number | undefined =>
  track.kind === 'minmax' && track.max.kind === 'fixed' ? Math.max(current, track.max.value) : undefined;

/** 合并相同 range，并以 span/start 稳定排序 */
const aggregateConstraints = (constraints: ReadonlyArray<GridTrackConstraint>): Array<GridTrackConstraint> => {
  const aggregated = new Map<string, GridTrackConstraint>();

  for (const constraint of constraints) {
    const key = `${constraint.start}:${constraint.span}`;
    const previous = aggregated.get(key);
    aggregated.set(key, {
      start: constraint.start,
      span: constraint.span,
      minimum: Math.max(previous?.minimum ?? 0, constraint.minimum),
      natural: Math.max(previous?.natural ?? 0, constraint.natural),
    });
  }

  return [...aggregated.values()].sort((first, second) => first.span - second.span || first.start - second.start);
};

/** 让指定 track 集合以等权或 fraction 权重吸收当前 constraint deficit */
const growSelected = (
  sizes: Array<number>,
  tracks: ReadonlyArray<IRGridTrack>,
  constraint: GridTrackConstraint,
  target: number,
  indexes: ReadonlyArray<number>,
  weighted: boolean,
  ignoreHardMaximum = false,
): number => {
  const range = sizes.slice(constraint.start, constraint.start + constraint.span);
  const current = compensatedLayoutSum(range);
  const deficit = target - current;
  if (deficit <= layoutEpsilon(target, current) || indexes.length === 0) return Math.max(0, deficit);

  const selected = indexes.map(index => ({
    base: sizes[index],
    min: sizes[index],
    ...(!ignoreHardMaximum && hardMaximum(tracks[index], sizes[index]) !== undefined
      ? { max: hardMaximum(tracks[index], sizes[index]) }
      : {}),
    weight: weighted ? fractionFactor(tracks[index]) : 1,
  }));
  const selectedCurrent = compensatedLayoutSum(selected.map(value => value.base));
  const distributed = distributeWeightedLayoutSizes(selected, selectedCurrent + deficit);
  indexes.forEach((index, position) => (sizes[index] = distributed.values[position]));
  const after = compensatedLayoutSum(sizes.slice(constraint.start, constraint.start + constraint.span));

  return Math.max(0, target - after);
};

/** 求解不依赖 finite available size 的 minimum 与 natural profiles */
const solveProfiles = (
  tracks: ReadonlyArray<IRGridTrack>,
  constraints: ReadonlyArray<GridTrackConstraint>,
  finite: boolean,
): { minimum: Array<number>; natural: Array<number> } => {
  const ordered = aggregateConstraints(constraints);
  const minimum = tracks.map(track =>
    track.kind === 'fixed' ? track.value : track.kind === 'minmax' && track.min.kind === 'fixed' ? track.min.value : 0,
  );

  for (const constraint of ordered) {
    const rangeIndexes = Array.from({ length: constraint.span }, (_, offset) => constraint.start + offset);
    const naturalMinIndexes = rangeIndexes.filter(index => {
      const track = tracks[index];
      return track.kind === 'minmax' && track.min.kind === 'content' && track.min.mode === 'natural';
    });
    growSelected(minimum, tracks, constraint, constraint.natural, naturalMinIndexes, false, true);
    const remaining = growSelected(
      minimum,
      tracks,
      constraint,
      constraint.minimum,
      rangeIndexes.filter(index => {
        const track = tracks[index];
        return track.kind === 'content' || (track.kind === 'minmax' && track.max.kind !== 'fraction');
      }),
      false,
    );
    if (remaining > layoutEpsilon(remaining, 0)) {
      growSelected(
        minimum,
        tracks,
        constraint,
        constraint.minimum,
        rangeIndexes.filter(index => isFractionGrowth(tracks[index])),
        true,
      );
    }
  }

  const natural = [...minimum];

  for (const constraint of ordered) {
    const rangeIndexes = Array.from({ length: constraint.span }, (_, offset) => constraint.start + offset);
    const remaining = growSelected(
      natural,
      tracks,
      constraint,
      constraint.natural,
      rangeIndexes.filter(index => {
        const track = tracks[index];
        return (
          (track.kind === 'content' && track.mode === 'natural') ||
          (track.kind === 'minmax' && track.max.kind === 'content' && track.max.mode === 'natural')
        );
      }),
      false,
    );
    if (!finite && remaining > layoutEpsilon(remaining, 0)) {
      growSelected(
        natural,
        tracks,
        constraint,
        constraint.natural,
        rangeIndexes.filter(index => isFractionGrowth(tracks[index])),
        true,
      );
    }
  }

  return { minimum, natural };
};

/** 以 freeze-and-redistribute 求解 finite available size 下的 fraction tracks */
const resolveFractionTracks = (
  tracks: ReadonlyArray<IRGridTrack>,
  sizes: Array<number>,
  contentAvailable: number,
): void => {
  const fractionIndexes = tracks
    .map((track, index) => (isFractionGrowth(track) ? index : -1))
    .filter(index => index >= 0);
  const active = new Set(fractionIndexes);

  while (active.size > 0) {
    const fixedTotal = compensatedLayoutSum(sizes.filter((_, index) => !active.has(index)));
    const factorTotal = compensatedLayoutSum([...active].map(index => fractionFactor(tracks[index])));
    const unit = (contentAvailable - fixedTotal) / factorTotal;
    const frozen = [...active].filter(
      index => sizes[index] > fractionFactor(tracks[index]) * unit + layoutEpsilon(sizes[index], unit),
    );
    if (frozen.length > 0) {
      frozen.forEach(index => active.delete(index));
      continue;
    }

    [...active].forEach(index => (sizes[index] = Math.max(sizes[index], fractionFactor(tracks[index]) * unit)));
    break;
  }
};

/** 求解 Grid 单轴 minimum/natural profiles 与可选 finite track positions */
export const solveGridTracks = (
  tracks: ReadonlyArray<IRGridTrack>,
  constraints: ReadonlyArray<GridTrackConstraint>,
  options: { gap: number; availableSize?: number; distribution: LayoutDistribution },
): SolvedGridTracks => {
  const profiles = solveProfiles(tracks, constraints, options.availableSize !== undefined);
  const sizes = [...profiles.natural];
  let leading = 0;
  let between = options.gap;
  if (options.availableSize !== undefined) {
    const gaps = Math.max(0, tracks.length - 1) * options.gap;
    resolveFractionTracks(tracks, sizes, Math.max(0, options.availableSize - gaps));
    let free = options.availableSize - gaps - compensatedLayoutSum(sizes);
    if (options.distribution === LayoutDistribution.Stretch && free > 0) {
      const eligible = tracks
        .map((track, index) =>
          track.kind !== 'fixed' && !(track.kind === 'minmax' && track.max.kind === 'fixed') ? index : -1,
        )
        .filter(index => index >= 0);
      if (eligible.length > 0) {
        const share = free / eligible.length;
        eligible.forEach((index, position) => {
          const addition = position === eligible.length - 1 ? free - share * position : share;
          sizes[index] += addition;
        });
        free = 0;
      }
    }

    const offsets = resolveSpaceDistribution(options.distribution, free, tracks.length);
    leading = offsets.leading;
    between = options.gap + offsets.between;
  }

  return {
    minimumProfile: profiles.minimum,
    naturalProfile: profiles.natural,
    sizes,
    leading,
    between,
  };
};
