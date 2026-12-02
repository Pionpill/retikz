import type { IRDataModel } from '@retikz/data';
import {
  defineStatisticsReducerImplementation,
  defineRowSelectorImplementation,
  FieldMeasurementType,
  defineRowSelector,
  defineStatisticsReducer,
} from '@retikz/data';
import { Plot, PlotAxis, PlotTransform, PointMark } from '@retikz/plot-react';
import { Layout } from '@retikz/react';
import { z } from 'zod';

import { scoreRows } from './extension-statistics.data';

/** 取一组有限数值的中点 */
export const midpoint = defineStatisticsReducer({
  schema: z.strictObject({
    kind: z.literal('midpoint'),
    field: z.string().min(1),
    as: z.string().min(1),
  }),
  inputFields: operation => [operation.field],
  outputs: operation => [{ field: operation.as, type: FieldMeasurementType.Continuous }],
});

/** midpoint的本地计算实现 */
export const midpointImplementation = defineStatisticsReducerImplementation({
  definition: midpoint,
  reduce: (rows, operation) => {
    const values = rows.map(row => Number(row[operation.field])).filter(Number.isFinite);
    if (values.length === 0) return { [operation.as]: Number.NaN };
    return { [operation.as]: (Math.min(...values) + Math.max(...values)) / 2 };
  },
});

/** 选择一组数据中最接近均值的原始行 */
export const closestToMean = defineRowSelector({
  schema: z.strictObject({
    kind: z.literal('closest-to-mean'),
    field: z.string().min(1),
  }),
  inputFields: operation => [operation.field],
});

/** closestToMean的本地计算实现 */
export const closestToMeanImplementation = defineRowSelectorImplementation({
  definition: closestToMean,
  select: (rows, operation) => {
    const candidates = rows
      .map(row => ({ row, value: Number(row[operation.field]) }))
      .filter(candidate => Number.isFinite(candidate.value));
    if (candidates.length === 0) return [];

    const mean = candidates.reduce((sum, candidate) => sum + candidate.value, 0) / candidates.length;
    const selected = candidates.reduce((best, candidate) =>
      Math.abs(candidate.value - mean) < Math.abs(best.value - mean) ? candidate : best,
    );

    return [{ row: selected.row }];
  },
});

const model: IRDataModel = [
  { name: 'group', type: 'categorical' },
  { name: 'score', type: 'continuous' },
];

/** 构造使用自定义 midpoint reducer 的 summarize operation */
export const midpointSummaryOperationOf = () =>
  ({
    kind: 'summarize',
    params: {
      groupBy: ['group'],
      metrics: [{ kind: 'midpoint', field: 'score', as: 'midpoint' }],
    },
  }) as const;

/** 构造使用自定义 closest-to-mean selector 的 select operation */
export const closestToMeanSelectOperationOf = () =>
  ({
    kind: 'select',
    params: {
      groupBy: ['group'],
      selector: { kind: 'closest-to-mean', field: 'score' },
    },
  }) as const;

/** 并列渲染 reducer 生成行与 selector 保留行 */
export const renderExtensionStatisticsPreview = () => (
  <Layout>
    <Plot
      rows={scoreRows}
      model={model}

      width={250}
      height={220}
      position={[0, 20]}
      definitions={{ statisticsReducers: [midpoint] }}
      implementations={{ statisticsReducers: [midpointImplementation] }}
    >
      <PlotTransform operation={{ ...midpointSummaryOperationOf() }} />
      <PointMark encodings={{ position: { x: { field: 'group' }, y: { field: 'midpoint' } } }} />
      <PlotAxis dimension="x" />
      <PlotAxis dimension="y" grid />
    </Plot>
    <Plot
      rows={scoreRows}
      model={model}

      width={250}
      height={220}
      position={[270, 20]}
      definitions={{ rowSelectors: [closestToMean] }}
      implementations={{ rowSelectors: [closestToMeanImplementation] }}
    >
      <PlotTransform operation={{ ...closestToMeanSelectOperationOf() }} />
      <PointMark encodings={{ position: { x: { field: 'group' }, y: { field: 'score' } } }} />
      <PlotAxis dimension="x" />
      <PlotAxis dimension="y" grid />
    </Plot>
  </Layout>
);
