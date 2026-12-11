import type { IRSlopeChart } from '@retikz/chart/line';

import { chartSourceOf, normalizeChartPartitionEncodings } from '../../_authoring';
import type { InputSlopeChart } from './types';

/** 将 Slope Vanilla Input 组装为 exact Source */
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
