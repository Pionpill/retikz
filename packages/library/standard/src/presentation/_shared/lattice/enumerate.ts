import type { WithOptionalProperties } from '@retikz/foundation';

import { RetikzStandardError, RetikzStandardErrorCode } from '../../../_shared/errors';
import type { LatticeOptions, LatticeValue } from './types';

/** 单轴 lowering 允许生成的最大格点数 */
const MAX_LATTICE_VALUES_PER_AXIS = 10_000;

/** 修正相除时一个舍入误差造成的近整数索引，不扩大到相邻格点 */
const snapLatticeIndex = (index: number): number => {
  const nearest = Math.round(index);
  return Math.abs(nearest - index) <= Math.min(0.25, 2 * Number.EPSILON * Math.max(1, Math.abs(index)))
    ? nearest
    : index;
};

/** 返回格点索引或输出规模违反确定性 lowering 上限时的错误信息 */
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

const addBoundaryIfMissing = (values: Array<LatticeValue>, boundary: number): void => {
  if (values.some(item => Math.abs(item.value - boundary) <= Number.EPSILON * 16)) return;
  values.push({ value: boundary });
};

/** 按 origin-relative 整数索引枚举闭区间内的格点，并按需补足未命中的边界 */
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
