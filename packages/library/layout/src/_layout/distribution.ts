import { RetikzLayoutError, RetikzLayoutErrorCode } from '../errors';
import { LayoutDistribution } from './constants';

/** 参与加权空间分配的单个尺寸项 */
type WeightedLayoutSize = {
  /** 参与加权增减前的基础尺寸 */
  base: number;
  /** 分配后允许的最小尺寸 */
  min: number;
  /** 可选最大尺寸，省略时不设上限 */
  max?: number;
  /** 吸收剩余空间的相对权重，零表示不参与分配 */
  weight: number;
};

/** 加权空间分配后的各项目尺寸与未吸收的剩余空间 */
type WeightedLayoutDistribution = {
  /** 与输入顺序一致的最终尺寸 */
  values: Array<number>;
  /** 尺寸上下限约束后仍未被吸收的空间 */
  remaining: number;
};

/**
 * 计算两个有限数值用于布局收敛和对齐比较的相对容差
 * @param first 第一个参与比较的有限数值
 * @param second 第二个参与比较的有限数值
 * @returns 以两者绝对值与 `1` 中最大值为基准缩放后的相对容差
 * @throws {RetikzLayoutError} 当任一输入不是有限数时抛出 `RetikzLayoutErrorCode.GeometryInvalid`
 */
export const layoutEpsilon = (first: number, second: number): number => {
  if (!Number.isFinite(first) || !Number.isFinite(second)) {
    throw new RetikzLayoutError({
      code: RetikzLayoutErrorCode.GeometryInvalid,
      message: 'layoutEpsilon inputs must be finite',
      details: { first, second },
    });
  }

  return Math.max(1, Math.abs(first), Math.abs(second)) * Number.EPSILON * 64;
};

/**
 * 按输入顺序使用 Neumaier 补偿求和算法计算一组有限数值的和，降低浮点累加误差
 * @param values 待累加的有限数值列表
 * @returns 补偿求和后的有限累加结果
 * @throws {RetikzLayoutError} 当任一输入值或累加中间结果不是有限数时抛出 `RetikzLayoutErrorCode.GeometryInvalid`
 */
export const compensatedLayoutSum = (values: ReadonlyArray<number>): number => {
  let sum = 0;
  let compensation = 0;

  for (const [index, value] of values.entries()) {
    if (!Number.isFinite(value)) {
      throw new RetikzLayoutError({
        code: RetikzLayoutErrorCode.GeometryInvalid,
        message: 'Layout sum values must be finite',
        details: { index, value },
      });
    }

    const next = sum + value;
    if (!Number.isFinite(next)) {
      throw new RetikzLayoutError({
        code: RetikzLayoutErrorCode.GeometryInvalid,
        message: 'Layout sum must remain finite',
        details: { next, value },
      });
    }

    compensation += Math.abs(sum) >= Math.abs(value) ? sum - next + value : value - next + sum;
    if (!Number.isFinite(compensation)) {
      throw new RetikzLayoutError({
        code: RetikzLayoutErrorCode.GeometryInvalid,
        message: 'Layout sum must remain finite',
        details: { compensation, value },
      });
    }

    sum = next;
  }

  const result = sum + compensation;
  if (!Number.isFinite(result)) {
    throw new RetikzLayoutError({
      code: RetikzLayoutErrorCode.GeometryInvalid,
      message: 'Layout sum must remain finite',
      details: { compensation, result, sum },
    });
  }

  return result;
};

/** 将候选尺寸限制在当前项允许的最小与最大范围内 */
const clampWeightedValue = (value: number, item: WeightedLayoutSize): number =>
  item.max === undefined ? Math.max(value, item.min) : Math.min(Math.max(value, item.min), item.max);

/** 校验当前项权重为有限非负数，并将基础尺寸限制在允许范围内 */
const initialValueOf = (item: WeightedLayoutSize, index: number): number => {
  if (!Number.isFinite(item.weight) || item.weight < 0) {
    throw new RetikzLayoutError({
      code: RetikzLayoutErrorCode.GeometryInvalid,
      message: `Weighted layout item ${index} weight must be finite and non-negative`,
      details: { field: 'weight', index, value: item.weight },
    });
  }

  return clampWeightedValue(item.base, item);
};

/** 判断当前项在给定增减方向上是否仍未触及上下限、可以继续吸收剩余空间 */
const canAccept = (item: WeightedLayoutSize, value: number, direction: 1 | -1): boolean =>
  direction > 0
    ? item.max === undefined || value < item.max - layoutEpsilon(value, item.max)
    : value > item.min + layoutEpsilon(value, item.min);

/**
 * 在给定总空间与上下限约束下，按权重迭代分配各项尺寸并返回无法吸收的剩余空间
 * @description 每一轮按未触及边界项的权重占比分摊当前剩余空间并钳制到上下限；迭代结束后若仍存在可由末尾未饱和项吸收的残差，则由最后一个满足边界约束的项吸收
 * @param items 待分配尺寸的项目列表，包含基础尺寸、上下限与权重
 * @param total 需要分配的目标总空间，必须为有限非负数
 * @returns 按输入顺序排列的最终尺寸数组，以及受上下限限制仍未被吸收的剩余空间
 * @throws {RetikzLayoutError} 当 `total` 或任一项的 `weight` 非有限或小于 `0` 时抛出 `RetikzLayoutErrorCode.GeometryInvalid`
 */
export const distributeWeightedLayoutSizes = (
  items: ReadonlyArray<WeightedLayoutSize>,
  total: number,
): WeightedLayoutDistribution => {
  if (!Number.isFinite(total) || total < 0) {
    throw new RetikzLayoutError({
      code: RetikzLayoutErrorCode.GeometryInvalid,
      message: 'Weighted layout total must be finite and non-negative',
      details: { total },
    });
  }

  const values = items.map(initialValueOf);
  let remaining = total - compensatedLayoutSum(values);

  for (let round = 0; round <= items.length; round += 1) {
    if (Math.abs(remaining) <= layoutEpsilon(total, total - remaining)) break;
    const direction = remaining > 0 ? 1 : -1;
    const eligible = items
      .map((item, index) => ({ item, index }))
      .filter(({ item, index }) => item.weight > 0 && canAccept(item, values[index], direction));
    const weightSum = compensatedLayoutSum(eligible.map(({ item }) => item.weight));
    if (eligible.length === 0 || weightSum === 0) break;

    for (const { item, index } of eligible) {
      const proposed = values[index] + (remaining * item.weight) / weightSum;
      values[index] = clampWeightedValue(proposed, item);
    }

    remaining = total - compensatedLayoutSum(values);
  }

  if (remaining !== 0) {
    const direction = remaining > 0 ? 1 : -1;

    for (let index = items.length - 1; index >= 0; index -= 1) {
      const item = items[index];
      const proposed = values[index] + remaining;
      const withinLower = proposed >= item.min - layoutEpsilon(proposed, item.min);
      const withinUpper = item.max === undefined || proposed <= item.max + layoutEpsilon(proposed, item.max);
      if (item.weight > 0 && canAccept(item, values[index], direction) && withinLower && withinUpper) {
        values[index] = clampWeightedValue(proposed, item);
        remaining = total - compensatedLayoutSum(values);
        break;
      }
    }
  }

  if (Math.abs(remaining) <= layoutEpsilon(total, total - remaining)) remaining = 0;

  return { values, remaining };
};

/** 剩余空间在单轴上产生的起始偏移与附加项间距 */
export type SpaceDistributionOffsets = {
  /** 首项之前分配的附加空间 */
  leading: number;
  /** 相邻两项之间由分布规则额外产生的间距 */
  between: number;
};

/**
 * 根据单轴空间分布策略、剩余空间与项目数量计算起始偏移和项间附加间距
 * @description 当 `itemCount` 为 `0` 时返回全零结果；当 `remaining` 小于或等于 `0`（内容溢出）时，仅 `LayoutDistribution.End` 与 `LayoutDistribution.Center` 会产生负向起始偏移，其余策略均紧靠起始边排列
 * @param distribution 单轴剩余空间分布策略
 * @param remaining 当前轴可供分配的剩余空间，负值表示内容超出容器
 * @param itemCount 当前轴上参与排列的项目数量
 * @returns 首项前的起始偏移量与相邻项之间的附加间距
 */
export const resolveSpaceDistribution = (
  distribution: LayoutDistribution,
  remaining: number,
  itemCount: number,
): SpaceDistributionOffsets => {
  if (itemCount === 0) return { leading: 0, between: 0 };
  if (remaining <= 0) {
    if (distribution === LayoutDistribution.End) return { leading: remaining, between: 0 };
    if (distribution === LayoutDistribution.Center) return { leading: remaining / 2, between: 0 };
    return { leading: 0, between: 0 };
  }

  if (distribution === LayoutDistribution.End) return { leading: remaining, between: 0 };
  if (distribution === LayoutDistribution.Center) return { leading: remaining / 2, between: 0 };
  if (distribution === LayoutDistribution.SpaceBetween && itemCount > 1) {
    return { leading: 0, between: remaining / (itemCount - 1) };
  }

  if (distribution === LayoutDistribution.SpaceAround) {
    const between = remaining / itemCount;
    return { leading: between / 2, between };
  }

  if (distribution === LayoutDistribution.SpaceEvenly) {
    const between = remaining / (itemCount + 1);
    return { leading: between, between };
  }

  return { leading: 0, between: 0 };
};
