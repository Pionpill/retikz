import type { IRRangedDotChart } from '@retikz/chart/point';

import { chartSourceOf, normalizeChartPartitionEncodings } from '../../_authoring';
import type { InputRangedDotChart } from './types';

/**
 * 将范围点图无框架输入归一化为精确的 `IRRangedDotChart` Source IR
 * @param input 范围点图作者输入（支持展示槽位、坐标系与分面字段简写）
 * @returns 归一化后的范围点图 Source IR
 */
export const normalizeRangedDotChart = (input: InputRangedDotChart): IRRangedDotChart => {
  const { title, subtitle, note, source, encodings, properties, guides, marks, ...root } = input;
  return chartSourceOf({ title, subtitle, note, source }, root, {
    type: 'point',
    recipe: {
      chartType: 'ranged-dot',
      encodings: normalizeChartPartitionEncodings(encodings),
      ...(properties === undefined ? {} : { properties }),
      ...(guides === undefined ? {} : { guides }),
      ...(marks === undefined ? {} : { marks }),
    },
  });
};
