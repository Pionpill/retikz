import type { IRRegressionChart } from '@retikz/chart/point';

import { chartSourceOf, normalizeChartPartitionEncodings } from '../../_authoring';
import type { InputRegressionChart } from './types';

/**
 * 将回归图无框架输入归一化为精确的 `IRRegressionChart` Source IR
 * @param input 回归图作者输入（支持展示槽位、坐标系与分面字段简写）
 * @returns 归一化后的回归图 Source IR
 */
export const normalizeRegressionChart = (input: InputRegressionChart): IRRegressionChart => {
  const { title, subtitle, note, source, encodings, properties, guides, marks, ...root } = input;
  return chartSourceOf({ title, subtitle, note, source }, root, {
    type: 'point',
    recipe: {
      chartType: 'regression',
      encodings: normalizeChartPartitionEncodings(encodings),
      ...(properties === undefined ? {} : { properties }),
      ...(guides === undefined ? {} : { guides }),
      ...(marks === undefined ? {} : { marks }),
    },
  });
};
