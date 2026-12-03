import { isFiniteNumber } from '@retikz/math';

import { resolveFieldPath } from '../model';
import type { DataRecord } from '../shared';
import type { IRDataOrderBy } from './schema';
import { DataSortOrder } from './schema';

/** 判断排序值是否缺失或为非有限数值 */
const isMissingSortValue = (value: unknown): boolean =>
  value === undefined || value === null || (typeof value === 'number' && !isFiniteNumber(value));

/** 比较已读取的字段值，避免排序期间重复解析同一路径 */
const compareValues = (va: unknown, vb: unknown, order: DataSortOrder): number => {
  const aMissing = isMissingSortValue(va);
  const bMissing = isMissingSortValue(vb);
  if (aMissing || bMissing) {
    if (aMissing && bMissing) return 0;
    return aMissing ? 1 : -1;
  }

  const compared =
    isFiniteNumber(va) && isFiniteNumber(vb)
      ? va - vb
      : String(va) === String(vb)
        ? 0
        : String(va) < String(vb)
          ? -1
          : 1;

  return order === DataSortOrder.Descending ? -compared : compared;
};

/**
 * 按指定字段路径和排序方向比较两行数据
 * @description 缺失值与非有限数字（如 `NaN`、`Infinity`）始终排在有效值之后；两个有限数字按数值大小比较，其余按字符串序比较
 * @param a 左侧数据行
 * @param b 右侧数据行
 * @param path 字段名或点分路径
 * @param order 排序方向；省略时按 `DataSortOrder.Ascending` 升序
 * @returns 负数表示 `a` 在前，正数表示 `b` 在前，`0` 表示顺序等价
 */
export const compareRowsByFieldPath = (
  a: DataRecord,
  b: DataRecord,
  path: string,
  order: DataSortOrder = DataSortOrder.Ascending,
): number => {
  return compareValues(resolveFieldPath(a, path), resolveFieldPath(b, path), order);
};

/** ⚡单键稳定排序，每行只读取一次排序值 */
export const sortRowsByField = (
  rows: Array<DataRecord>,
  field: string,
  order: DataSortOrder = DataSortOrder.Ascending,
): Array<DataRecord> => {
  const entries = rows.map(row => ({ row, value: resolveFieldPath(row, field) }));
  if (entries.every((entry): entry is { row: DataRecord; value: number } => isFiniteNumber(entry.value))) {
    const direction = order === DataSortOrder.Descending ? -1 : 1;
    return entries.sort((a, b) => direction * (a.value - b.value)).map(entry => entry.row);
  }
  return entries.sort((a, b) => compareValues(a.value, b.value, order)).map(entry => entry.row);
};

/** 按 orderBy 稳定排序 rows；未传排序规则时返回浅拷贝 */
export const orderRows = (rows: Array<DataRecord>, orderBy?: Array<IRDataOrderBy>): Array<DataRecord> => {
  if (orderBy === undefined || orderBy.length === 0) return [...rows];

  return rows
    .map((row, index) => ({ row, index }))
    .sort((left, right) => {
      for (const order of orderBy) {
        const compared = compareRowsByFieldPath(left.row, right.row, order.field, order.order);
        if (compared !== 0) return compared;
      }

      return left.index - right.index;
    })
    .map(entry => entry.row);
};
