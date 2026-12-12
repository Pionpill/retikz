import type { IRStripChart } from '@retikz/chart/point';

import { chartSourceOf } from '../../_authoring';
import type { InputStripChart } from './types';

/**
 * 将条带图无框架输入归一化为精确的 `IRStripChart` Source IR
 * @param input 条带图作者输入（支持展示槽位与坐标系简写）
 * @returns 归一化后的条带图 Source IR
 */
export const normalizeStripChart = (input: InputStripChart): IRStripChart => {
  const { title, subtitle, note, source, encodings, properties, guides, marks, ...root } = input;
  return chartSourceOf({ title, subtitle, note, source }, root, {
    type: 'point',
    recipe: {
      chartType: 'strip',
      encodings,
      ...(properties === undefined ? {} : { properties }),
      ...(guides === undefined ? {} : { guides }),
      ...(marks === undefined ? {} : { marks }),
    },
  });
};
