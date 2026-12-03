import type { input } from 'zod';

import type { ReducerOperationSchema } from '../../../src';
import type { DataEvalCase } from '../../create-suite';

/** 自然语言任务及独立参考配置 */
export const metricsCases: Array<DataEvalCase<input<typeof ReducerOperationSchema>>> = [
  {
    id: 'R001',
    task: '输出记录条数到 n。',
    expected: {
      kind: 'count',
      as: 'n',
    },
  },
  {
    id: 'R002',
    task: '把 latency 的总和写入 v。',
    expected: {
      kind: 'sum',
      field: 'latency',
      as: 'v',
    },
  },
  {
    id: 'R003',
    task: '把 latency 的算术平均值写入 v。',
    expected: {
      kind: 'mean',
      field: 'latency',
      as: 'v',
    },
    contrastId: 'R004',
  },
  {
    id: 'R004',
    task: '把 latency 的中位数写入 v。',
    expected: {
      kind: 'median',
      field: 'latency',
      as: 'v',
    },
    contrastId: 'R003',
  },
  {
    id: 'R005',
    task: '把 latency 的最小值写入 v。',
    expected: {
      kind: 'min',
      field: 'latency',
      as: 'v',
    },
    contrastId: 'R006',
  },
  {
    id: 'R006',
    task: '把 latency 的最大值写入 v。',
    expected: {
      kind: 'max',
      field: 'latency',
      as: 'v',
    },
    contrastId: 'R005',
  },
  {
    id: 'R007',
    task: '同时将 latency 的最小值、最大值分别写入 low、high。',
    expected: {
      kind: 'extent',
      field: 'latency',
      as: {
        min: 'low',
        max: 'high',
      },
    },
  },
  {
    id: 'R008',
    task: '将 latency 的第 95 百分位数写入 tail。',
    expected: {
      kind: 'quantile',
      field: 'latency',
      p: 0.95,
      as: 'tail',
    },
  },
  {
    id: 'R009',
    task: '对 latency 求四分位带。两端写 q1、q3，中位点写 mid，带宽写 iqr。用带宽的两倍确定围栏，围栏写 lf、uf，实际须端写 lw、uw；样本极值另写 min、max，样本量写 n。',
    expected: {
      kind: 'quantile-band',
      field: 'latency',
      lowerP: 0.25,
      upperP: 0.75,
      outputs: {
        lower: 'q1',
        upper: 'q3',
        points: [
          {
            p: 0.5,
            as: 'mid',
          },
        ],
        spread: 'iqr',
        lowerFence: 'lf',
        upperFence: 'uf',
        whiskerMin: 'lw',
        whiskerMax: 'uw',
        min: 'min',
        max: 'max',
        count: 'n',
      },
      whisker: {
        kind: 'spread',
        factor: 2,
      },
    },
  },
  {
    id: 'R010',
    task: '对 latency 求四分位带，边界写 q1、q3，以样本极值为须端，写 lw、uw。',
    expected: {
      kind: 'quantile-band',
      field: 'latency',
      lowerP: 0.25,
      upperP: 0.75,
      outputs: {
        lower: 'q1',
        upper: 'q3',
        whiskerMin: 'lw',
        whiskerMax: 'uw',
      },
      whisker: {
        kind: 'minMax',
      },
    },
  },
  {
    id: 'R011',
    task: '使用注册的 weighted-total 统计操作，配置为 field 取 sales、weight 取 qty、as 取 total。',
    expected: {
      kind: 'weighted-total',
      field: 'sales',
      weight: 'qty',
      as: 'total',
    },
  },
  {
    id: 'R012',
    task: '已注册 clipped-mean 的配置要求：limits 为 [0,10]，weight 为 0.5，missing 为 null，strict 为 false，source 为含 field:sales 的对象。',
    expected: {
      kind: 'clipped-mean',
      limits: [0, 10],
      weight: 0.5,
      missing: null,
      strict: false,
      source: { field: 'sales' },
    },
  },
];
