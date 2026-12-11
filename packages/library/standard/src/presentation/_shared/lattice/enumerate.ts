import type { WithOptionalProperties } from '@retikz/foundation';

import { RetikzStandardError, RetikzStandardErrorCode } from '../../../_shared/errors';
import type { LatticeOptions, LatticeValue } from './types';

/** 单轴允许枚举的最大规则格点数量上限 */
const MAX_LATTICE_VALUES_PER_AXIS = 10_000;

/**
 * 修正浮点除法产生的极小舍入偏差，使接近整数的格点序号对齐到对应整数
 *
 * @param index 除法得到的原始格点序号
 * @returns 落在容差内时返回最近整数，否则原样返回
 */
const snapLatticeIndex = (index: number): number => {
  const nearest = Math.round(index);
  return Math.abs(nearest - index) <= Math.min(0.25, 2 * Number.EPSILON * Math.max(1, Math.abs(index)))
    ? nearest
    : index;
};

/**
 * 检查给定区间与步长下的格点序号和数量是否超出安全枚举上限
 *
 * @param options 枚举区间、正向间距与对齐基准；`includeBoundary` 不影响规则格点数量检查
 * @returns 当首尾序号超出安全整数范围或规则格点数超过上限时返回错误说明，合法时返回 `undefined`
 */
export const getLatticeRangeError = ({
  min,
  max,
  spacing,
  origin,
}: WithOptionalProperties<LatticeOptions, 'includeBoundary'>): string | undefined => {
  const firstIndex = Math.ceil(snapLatticeIndex((min - origin) / spacing));
  const lastIndex = Math.floor(snapLatticeIndex((max - origin) / spacing));

  if (firstIndex > lastIndex) return undefined;
  if (!Number.isSafeInteger(firstIndex) || !Number.isSafeInteger(lastIndex)) {
    return 'Grid lattice indices must be finite safe integers.';
  }

  const count = lastIndex - firstIndex + 1;
  if (!Number.isSafeInteger(count) || count > MAX_LATTICE_VALUES_PER_AXIS) {
    return `Grid lattice enumeration exceeds ${MAX_LATTICE_VALUES_PER_AXIS} values per axis.`;
  }

  return undefined;
};

/**
 * 在格点列表中尚未覆盖目标边界时补入无序号的边界条目
 *
 * @param values 待补齐的格点列表
 * @param boundary 需要确保出现的边界坐标
 */
const addBoundaryIfMissing = (values: Array<LatticeValue>, boundary: number): void => {
  if (values.some(item => Math.abs(item.value - boundary) <= Number.EPSILON * 16)) return;
  values.push({ value: boundary });
};

/**
 * 按对齐基准 `origin` 的整数倍间距枚举闭区间内的全部格点，并按需补齐未命中的区间端点
 *
 * 规则格点按整数序号递增生成并夹紧在闭区间内；当 `includeBoundary` 为 `true` 时，结果会按坐标升序重新排列
 *
 * @param options 单轴枚举区间、间距、对齐基准及边界补齐选项
 * @returns 按坐标升序排列的格点列表；区间内无规则格点且未补边界时返回空数组
 * @throws {RetikzStandardError} 格点序号超出安全整数范围或单轴格点数超过上限时抛出 `SchemaInvariant` 错误
 */
export const enumerateLattice = (options: LatticeOptions): Array<LatticeValue> => {
  const { min, max, spacing, origin, includeBoundary } = options;
  const rangeError = getLatticeRangeError(options);
  if (rangeError !== undefined) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.SchemaInvariant,
      message: rangeError,
      details: { max, min, origin, spacing },
    });
  }

  const firstIndex = Math.ceil(snapLatticeIndex((min - origin) / spacing));
  const lastIndex = Math.floor(snapLatticeIndex((max - origin) / spacing));
  const values: Array<LatticeValue> = [];

  for (let index = firstIndex; index <= lastIndex; index += 1) {
    values.push({ value: Math.max(min, Math.min(max, origin + index * spacing)), index });
  }

  if (!includeBoundary) return values;

  const withBoundary = [...values];
  addBoundaryIfMissing(withBoundary, min);
  addBoundaryIfMissing(withBoundary, max);

  return withBoundary.sort((left, right) => left.value - right.value);
};
