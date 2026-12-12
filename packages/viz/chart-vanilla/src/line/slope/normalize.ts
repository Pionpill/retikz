import type { IRSlopeChart } from '@retikz/chart/line';

import { chartSourceOf, normalizeChartPartitionEncodings } from '../../_authoring';
import type { InputSlopeChart } from './types';

/**
 * 将坡度图无框架输入归一化为精确的 `IRSlopeChart` Source IR
 * @param input 坡度图作者输入（支持展示槽位、坐标系与分面字段简写）
 * @returns 归一化后的坡度图 Source IR
 */
export const normalizeSlopeChart = (input: InputSlopeChart): IRSlopeChart => {
  const { title, subtitle, note, source, encodings, properties, guides, marks, ...root } = input;
  return chartSourceOf({ title, subtitle, note, source }, root, {
    type: 'line',
    recipe: {
      chartType: 'slope',
      encodings: normalizeChartPartitionEncodings(encodings),
      ...(properties === undefined ? {} : { properties }),
      ...(guides === undefined ? {} : { guides }),
      ...(marks === undefined ? {} : { marks }),
    },
  });
};
