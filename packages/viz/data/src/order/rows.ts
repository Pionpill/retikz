import { isFiniteNumber } from '@retikz/math';

import { resolveFieldPath } from '../model';
import type { ExternalRow } from '../shared';
import type { IRDataOrderBy } from './schema';
import { DataSortOrder } from './schema';

/** 判断排序值是否缺失或为非有限数值 */
const isMissingSortValue = (value: unknown): boolean =>
  value === undefined || value === null || (typeof value === 'number' && !isFiniteNumber(value));

/**
 * 按字段路径和方向比较两行
 * @description missing / 非有限数值始终排在有效值之后；有限数值按数值比较，其余按稳定字符串序比较
 */
export const compareRowsByFieldPath = (
  a: ExternalRow,
  b: ExternalRow,
  path: string,
  order: DataSortOrder = DataSortOrder.Ascending,
): number => {
  return compareValues(resolveFieldPath(a, path), resolveFieldPath(b, path), order);
};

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

/** ⚡单键稳定排序，每行只读取一次排序值 */
export const sortRowsByField = (
  rows: Array<ExternalRow>,
  field: string,
  order: DataSortOrder = DataSortOrder.Ascending,
): Array<ExternalRow> => {
  const entries = rows.map(row => ({ row, value: resolveFieldPath(row, field) }));
  if (entries.every((entry): entry is { row: ExternalRow; value: number } => isFiniteNumber(entry.value))) {
    const direction = order === DataSortOrder.Descending ? -1 : 1;
    return entries.sort((a, b) => direction * (a.value - b.value)).map(entry => entry.row);
  }
  return entries.sort((a, b) => compareValues(a.value, b.value, order)).map(entry => entry.row);
};

/** 按 orderBy 稳定排序 rows；未传排序规则时返回浅拷贝 */
export const orderRows = (rows: Array<ExternalRow>, orderBy?: Array<IRDataOrderBy>): Array<ExternalRow> => {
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
