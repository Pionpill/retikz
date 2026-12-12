import type { IRLineChart } from '@retikz/chart/line';

import { chartSourceOf, normalizeChartPartitionEncodings } from '../../_authoring';
import type { InputLineChart } from './types';

/**
 * 将折线图无框架输入归一化为精确的 `IRLineChart` Source IR
 * @param input 折线图作者输入（支持展示槽位、坐标系与分面字段简写）
 * @returns 归一化后的折线图 Source IR
 */
export const normalizeLineChart = (input: InputLineChart): IRLineChart => {
  const { title, subtitle, note, source, encodings, properties, guides, marks, ...root } = input;
  return chartSourceOf({ title, subtitle, note, source }, root, {
    type: 'line',
    recipe: {
      chartType: 'line',
      encodings: normalizeChartPartitionEncodings(encodings),
      ...(properties === undefined ? {} : { properties }),
      ...(guides === undefined ? {} : { guides }),
      ...(marks === undefined ? {} : { marks }),
    },
  });
};
