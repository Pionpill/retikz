import type { IRScatterChart } from '@retikz/chart/point';

import { chartSourceOf, normalizeChartPartitionEncodings } from '../../_authoring';
import type { InputScatterChart } from './types';

/**
 * 将散点图无框架输入归一化为精确的 `IRScatterChart` Source IR
 * @param input 散点图作者输入（支持展示槽位、坐标系与分面字段简写）
 * @returns 归一化后的散点图 Source IR
 */
export const normalizeScatterChart = (input: InputScatterChart): IRScatterChart => {
  const { title, subtitle, note, source, encodings, properties, guides, marks, ...root } = input;
  return chartSourceOf({ title, subtitle, note, source }, root, {
    type: 'point',
    recipe: {
      chartType: 'scatter',
      encodings: normalizeChartPartitionEncodings(encodings),
      ...(properties === undefined ? {} : { properties }),
      ...(guides === undefined ? {} : { guides }),
      ...(marks === undefined ? {} : { marks }),
    },
  });
};
