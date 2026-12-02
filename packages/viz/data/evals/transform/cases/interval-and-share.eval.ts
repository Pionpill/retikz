import type { input } from 'zod';

import type { TransformSchema } from '../../../src';
import type { DataEvalCase } from '../../create-suite';

/** 自然语言任务及独立参考配置 */
export const intervalAndShareCases: Array<DataEvalCase<input<typeof TransformSchema>>> = [
  {
    id: 'T008',
    task: '把每行 sales 换成在全部行中的份额，覆盖原字段，不新增列。',
    expected: {
      kind: 'normalize',
      params: {
        field: 'sales',
      },
    },
  },
  {
    id: 'T009',
    task: '按 region 和 year 的组合计算每行 sales 占该组的百分比，写入 pct，保留 sales。',
    expected: {
      kind: 'normalize',
      params: {
        field: 'sales',
        groupBy: ['region', 'year'],
        basis: 'percent',
        as: 'pct',
      },
    },
  },
  {
    id: 'T010',
    task: '每行独立生成 lo 到 hi 的区间，从常数 -5 到本行 sales，不跨行累加。',
    expected: {
      kind: 'derive-interval',
      params: {
        from: 'sales',
        baseline: -5,
        startField: 'lo',
        endField: 'hi',
      },
    },
  },
  {
    id: 'T011',
    task: '每行独立生成 lo 到 hi 的区间，起点来自 low，终点来自 high。',
    expected: {
      kind: 'derive-interval',
      params: {
        startFrom: 'low',
        endFrom: 'high',
        startField: 'lo',
        endField: 'hi',
      },
    },
  },
  {
    id: 'T012',
    task: '按 month 分栈，同栈按 series 区分段，累加 sales，正负值分开从零向两侧堆叠；区间写 lo 和 hi。',
    expected: {
      kind: 'stack',
      params: {
        x: 'month',
        y: 'sales',
        groupBy: 'series',
        offset: 'diverging',
        startField: 'lo',
        endField: 'hi',
      },
    },
  },
  {
    id: 'T013',
    task: '不分栈，把所有行按原顺序累计 sales，使用默认区间列。',
    expected: {
      kind: 'stack',
      params: {
        y: 'sales',
      },
    },
  },
  {
    id: 'T014',
    task: '对数值位置 age 和 score 分别在横、纵两个方向施加最多 0.2 个数据单位的扰动，随机种子为 7。',
    expected: {
      kind: 'jitter',
      params: {
        xField: 'age',
        yField: 'score',
        axis: 'both',
        amount: 0.2,
        seed: 7,
      },
    },
  },
  {
    id: 'T028',
    task: '显式指定从零累加，按 month 分栈并取 sales 为段值，使用默认区间列。',
    expected: { kind: 'stack', params: { x: 'month', y: 'sales', offset: 'zero' } },
  },
  {
    id: 'T029',
    task: '将非负值累加后缩放到总长 1，按 month 分栈并取 sales 为段值，使用默认区间列。',
    expected: { kind: 'stack', params: { x: 'month', y: 'sales', offset: 'normalize' } },
  },
  {
    id: 'T030',
    task: '让整栈围绕零居中，按 month 分栈并取 sales 为段值，使用默认区间列。',
    expected: { kind: 'stack', params: { x: 'month', y: 'sales', offset: 'center' } },
  },
  {
    id: 'T031',
    task: '让各段重叠而不接续累加，按 month 分栈并取 sales 为段值，使用默认区间列。',
    expected: { kind: 'stack', params: { x: 'month', y: 'sales', offset: 'overlap' } },
  },
  {
    id: 'T032',
    task: '只沿纵向扰动数值列 height，最大偏移 0.5 个数据单位，横向不变。',
    expected: { kind: 'jitter', params: { axis: 'y', yField: 'height', amount: 0.5 } },
  },
  {
    id: 'T033',
    task: '只沿横向扰动数值列 width，明确方向，使用默认扰动幅度。',
    expected: { kind: 'jitter', params: { axis: 'x', xField: 'width' } },
  },
  {
    id: 'T034',
    task: '将 sales 的全局份额写进 share，显式指定用 0 到 1 的比例而非百分数。',
    expected: { kind: 'normalize', params: { field: 'sales', as: 'share', basis: 'fraction' } },
  },
];
