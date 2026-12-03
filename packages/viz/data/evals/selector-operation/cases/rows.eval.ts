import type { input } from 'zod';

import type { SelectorOperationSchema } from '../../../src';
import type { DataEvalCase } from '../../create-suite';

/** 自然语言任务及独立参考配置 */
export const rowsCases: Array<DataEvalCase<input<typeof SelectorOperationSchema>>> = [
  {
    id: 'S001',
    task: '保留 sales 最小的记录，并列时全取。',
    expected: {
      kind: 'min',
      by: 'sales',
      tie: 'all',
    },
    contrastId: 'S002',
  },
  {
    id: 'S002',
    task: '保留 sales 最大的记录，并列时全取。',
    expected: {
      kind: 'max',
      by: 'sales',
      tie: 'all',
    },
    contrastId: 'S001',
  },
  {
    id: 'S003',
    task: '按当前顺序取第一条。',
    expected: {
      kind: 'first',
    },
    contrastId: 'S004',
  },
  {
    id: 'S004',
    task: '按当前顺序取最后一条。',
    expected: {
      kind: 'last',
    },
    contrastId: 'S003',
  },
  {
    id: 'S005',
    task: '保留 sales 最高的两条，并列取先出现的。',
    expected: {
      kind: 'top',
      by: 'sales',
      n: 2,
      tie: 'first',
    },
    contrastId: 'S006',
  },
  {
    id: 'S006',
    task: '保留 sales 最低的两条，并列取先出现的。',
    expected: {
      kind: 'bottom',
      by: 'sales',
      n: 2,
      tie: 'first',
    },
    contrastId: 'S005',
  },
  {
    id: 'S007',
    task: '先按 day 降序，再按 store 升序，取排序后的第三行。',
    expected: {
      kind: 'nth',
      orderBy: [
        {
          field: 'day',
          order: 'descending',
        },
        {
          field: 'store',
          order: 'ascending',
        },
      ],
      index: 2,
    },
  },
  {
    id: 'S008',
    task: '保留 sales 在四分位带之外的原始行，明确以带本身为边界。',
    expected: {
      kind: 'outside-quantile-band',
      field: 'sales',
      lowerP: 0.25,
      upperP: 0.75,
      boundary: {
        kind: 'band',
      },
    },
    contrastId: 'S009',
  },
  {
    id: 'S009',
    task: '保留 sales 在四分位带向外延伸两倍带宽的围栏之外的原始行。',
    expected: {
      kind: 'outside-quantile-band',
      field: 'sales',
      lowerP: 0.25,
      upperP: 0.75,
      boundary: {
        kind: 'spread',
        factor: 2,
      },
    },
    contrastId: 'S008',
  },
  {
    id: 'S010',
    task: '使用注册的 nearest-row 选择器，其 anchor 配置为含 day:7 的对象。',
    expected: {
      kind: 'nearest-row',
      anchor: {
        day: 7,
      },
    },
  },
  {
    id: 'S011',
    task: '按 day 降序排列后取第一行。',
    expected: {
      kind: 'first',
      orderBy: [
        {
          field: 'day',
          order: 'descending',
        },
      ],
    },
    contrastId: 'S012',
  },
  {
    id: 'S012',
    task: '按 day 降序排列后取最后一行。',
    expected: {
      kind: 'last',
      orderBy: [
        {
          field: 'day',
          order: 'descending',
        },
      ],
    },
    contrastId: 'S011',
  },
  {
    id: 'S013',
    task: '已注册 quality-row 的配置要求：prefer 为 [2,1]，threshold 为 0.8，missing 为 null，strict 为 false，unit 为 ratio。',
    expected: { kind: 'quality-row', prefer: [2, 1], threshold: 0.8, missing: null, strict: false, unit: 'ratio' },
  },
];
