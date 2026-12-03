import { RetikzDataError } from '../error';
import type { ExternalDatasets, DataRecord } from './types';

/**
 * 合并多份具名外部数据集，不复制行数组内容
 * @description 同名数据集仅允许指向同一个数组引用，避免静默覆盖不同来源的数据
 * @param contributions 待合并的数据集映射表列表
 * @returns 合并后的新数据集映射表，各条目保留原行数组引用
 * @throws {RetikzDataError} 存在同名数据集但行数组引用不同
 */
export const mergeExternalDatasets = (contributions: ReadonlyArray<ExternalDatasets>): ExternalDatasets => {
  const datasets = new Map<string, Array<DataRecord>>();

  for (const contribution of contributions) {
    for (const [reference, rows] of Object.entries(contribution)) {
      if (datasets.has(reference) && !Object.is(datasets.get(reference), rows)) {
        throw new RetikzDataError(`dataset "${reference}" conflicts by identity`);
      }
      datasets.set(reference, rows);
    }
  }

  return Object.fromEntries(datasets);
};
