import type { IRBubbleChart } from '@retikz/chart/point';

import { chartSourceOf, normalizeChartPartitionEncodings } from '../../_authoring';
import type { InputBubbleChart } from './types';

/**
 * 将气泡图无框架输入归一化为精确的 `IRBubbleChart` Source IR
 * @param input 气泡图作者输入（支持展示槽位、坐标系与分面字段简写）
 * @returns 归一化后的气泡图 Source IR
 */
export const normalizeBubbleChart = (input: InputBubbleChart): IRBubbleChart => {
  const { title, subtitle, note, source, encodings, properties, guides, marks, ...root } = input;
  return chartSourceOf({ title, subtitle, note, source }, root, {
    type: 'point',
    recipe: {
      chartType: 'bubble',
      encodings: normalizeChartPartitionEncodings(encodings),
      ...(properties === undefined ? {} : { properties }),
      ...(guides === undefined ? {} : { guides }),
      ...(marks === undefined ? {} : { marks }),
    },
  });
};
