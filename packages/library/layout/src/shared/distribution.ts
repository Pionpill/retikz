import { RetikzLayoutError, RetikzLayoutErrorCode } from '../errors';
import { LayoutDistribution } from './constants';

/** 可参与稳定加权分配的数值项 */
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

/** 加权分配后的数值与无法吸收的剩余空间 */
type WeightedLayoutDistribution = {
  /** 与输入顺序一致的最终尺寸 */
  values: Array<number>;
  /** 尺寸上下限约束后仍未被吸收的空间 */
  remaining: number;
};

/** 计算有限数值之间用于布局收敛判断的统一相对 epsilon */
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

/** 按输入顺序执行 Neumaier compensated summation */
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

/** 把候选值钳到当前项的有限边界 */
const clampWeightedValue = (value: number, item: WeightedLayoutSize): number =>
  item.max === undefined ? Math.max(value, item.min) : Math.min(Math.max(value, item.min), item.max);

/** 校验上游乘法可能溢出的有限权重并首次钳制基础值 */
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

/** 判断当前数值是否仍可吸收指定方向的剩余空间 */
const canAccept = (item: WeightedLayoutSize, value: number, direction: 1 | -1): boolean =>
  direction > 0
    ? item.max === undefined || value < item.max - layoutEpsilon(value, item.max)
    : value > item.min + layoutEpsilon(value, item.min);

/** 按稳定 index 执行有界 weighted water-fill，并显式返回无法分配的 remainder */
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
  /** 相邻项之间分配的附加空间，不包含固定 gap */
  between: number;
};

/** 把单轴剩余空间解析为确定的起始偏移与附加项间距 */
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
