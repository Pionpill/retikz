import type { IRConnectedScatterChart } from '@retikz/chart/point';

import { chartSourceOf, normalizeChartPartitionEncodings } from '../../_authoring';
import type { InputConnectedScatterChart } from './types';

/** 将 Connected Scatter Vanilla Input 组装为 exact Source */
export const normalizeConnectedScatterChart = (input: InputConnectedScatterChart): IRConnectedScatterChart => {
  const { title, subtitle, note, source, encodings, properties, guides, marks, ...root } = input;
  return chartSourceOf({ title, subtitle, note, source }, root, {
    type: 'point',
    recipe: {
      chartType: 'connected-scatter',
      encodings: normalizeChartPartitionEncodings(encodings),
      ...(properties === undefined ? {} : { properties }),
      ...(guides === undefined ? {} : { guides }),
      ...(marks === undefined ? {} : { marks }),
    },
  });
};
