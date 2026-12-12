import {
  LayoutDistribution,
  compensatedLayoutSum,
  distributeWeightedLayoutSizes,
  layoutEpsilon,
  resolveSpaceDistribution,
} from '../_layout';
import type { IRGridTrack } from './schema';

/** 作用于单个或多个连续网格轨道的内容尺寸约束 */
export type GridTrackConstraint = {
  /** 受约束的首条轨道零基索引 */
  start: number;
  /** 共同承载该约束的连续轨道数量 */
  span: number;
  /** 跨轨道内容要求的最小尺寸 */
  minimum: number;
  /** 跨轨道内容要求的自然尺寸 */
  natural: number;
};

/** 网格单轴轨道求解结果，包含固有尺寸轮廓与最终空间分布 */
type SolvedGridTracks = {
  /** 每条轨道的最小内容尺寸轮廓，保持轨道顺序 */
  minimumProfile: Array<number>;
  /** 每条轨道的自然内容尺寸轮廓，保持轨道顺序 */
  naturalProfile: Array<number>;
  /** 空间分配完成后每条轨道的最终尺寸 */
  sizes: Array<number>;
  /** 第一条轨道之前的起始分布留白 */
  leading: number;
  /** 相邻轨道之间的最终间距，包含固定间距与额外分布留白 */
  between: number;
};

/**
 * 判断轨道是否按剩余空间份额参与增长分配
 * @param track 待判断的轨道定义
 * @returns 轨道本身为份额模式或 `minmax` 上限为份额模式时返回 `true`
 */
const isFractionGrowth = (track: IRGridTrack): boolean =>
  track.kind === 'fraction' || (track.kind === 'minmax' && track.max.kind === 'fraction');

/**
 * 读取轨道的剩余空间分配权重
 * @param track 轨道定义
 * @returns 份额轨道对应的正权重系数；非份额轨道返回 `0`
 */
const fractionFactor = (track: IRGridTrack): number =>
  track.kind === 'fraction'
    ? track.factor
    : track.kind === 'minmax' && track.max.kind === 'fraction'
      ? track.max.factor
      : 0;

/**
 * 读取 `minmax` 轨道的固定尺寸上限，并保证上限不低于轨道当前已分配尺寸
 * @param track 轨道定义
 * @param current 轨道当前已分配的尺寸
 * @returns 有效的固定上限值；轨道没有固定上限时返回 `undefined`
 */
const hardMaximum = (track: IRGridTrack, current: number): number | undefined =>
  track.kind === 'minmax' && track.max.kind === 'fixed' ? Math.max(current, track.max.value) : undefined;

/**
 * 合并起止范围相同的轨道约束，并按跨度从小到大、起点从小到大稳定排序
 * @description 合并时取各约束在最小尺寸与自然尺寸上的最大值，确保小跨度约束先于大跨度约束生效
 * @param constraints 原始轨道尺寸约束列表
 * @returns 去重合并并排序后的轨道约束列表
 */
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

/**
 * 将当前轨道区间与目标尺寸之间的差额分配给指定的候选轨道，并原地更新尺寸数组
 * @param sizes 当前各轨道尺寸数组，会在函数内原地更新
 * @param tracks 完整轨道定义列表
 * @param constraint 当前处理的轨道区间约束
 * @param target 区间需要达到的目标总尺寸
 * @param indexes 允许吸收差额的候选轨道索引列表
 * @param weighted 为 `true` 时按份额权重分配差额，否则由候选轨道均分
 * @param ignoreHardMaximum 为 `true` 时忽略 `minmax` 的固定尺寸上限，默认为 `false`
 * @returns 分配完成后仍未能满足的非负剩余差额
 */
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

/**
 * 求解每条轨道的最小尺寸轮廓与自然尺寸轮廓
 * @description 先依据固定下限与各跨度约束计算最小尺寸，再在此基础上扩展自然尺寸；当不存在有限可用空间（`finite` 为 `false`）时，份额轨道也会在自然尺寸阶段吸收未能满足的内容差额
 * @param tracks 单轴上的完整轨道定义列表
 * @param constraints 轨道内容尺寸约束列表
 * @param finite 当前是否存在有限的容器可用尺寸
 * @returns 按轨道顺序排列的最小尺寸轮廓与自然尺寸轮廓
 */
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

/**
 * 在有限可用空间内按权重分配份额轨道尺寸，并原地更新轨道尺寸数组
 * @description 采用迭代冻结算法：若某条份额轨道当前尺寸已大于其按剩余空间算得的份额，则将其冻结并把剩余空间重新分配给其余活跃份额轨道
 * @param tracks 单轴上的完整轨道定义列表
 * @param sizes 当前各轨道尺寸数组，会在函数内原地更新
 * @param contentAvailable 扣除轨道固定间距后可供轨道使用的总尺寸
 */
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

/**
 * 求解网格单轴轨道的最小与自然尺寸轮廓，并在提供有限可用空间时计算最终轨道尺寸与分布间距
 * @description 当提供 `options.availableSize` 时，会依次执行份额轨道空间分配、拉伸分布余量填充以及首尾与轨道间留白计算；未提供时直接使用自然尺寸轮廓且仅保留固定间距
 * @param tracks 单轴上的完整轨道定义列表
 * @param constraints 来自子项测量的轨道内容尺寸约束列表
 * @param options 间距、可选可用空间与轨道组分布策略配置
 * @param options.gap 相邻轨道之间的固定间距
 * @param options.availableSize 容器内容区域在当前轴上的有限可用尺寸；省略时仅求解固有尺寸轮廓
 * @param options.distribution 存在剩余空间时轨道组的整体分布方式
 * @returns 包含最小轮廓、自然轮廓、最终轨道尺寸以及起始与轨道间间距的求解结果
 */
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
