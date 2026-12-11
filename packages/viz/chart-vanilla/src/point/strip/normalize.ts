import type { IRStripChart } from '@retikz/chart/point';

import { chartSourceOf } from '../../_authoring';
import type { InputStripChart } from './types';

/** 将 Strip Chart Vanilla Input 组装为精确 Source IR */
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
