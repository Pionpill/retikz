import type { input } from 'zod';

import type { TransformSchema } from '../../../src';
import type { DataEvalCase } from '../../create-suite';

/** 自然语言任务及独立参考配置 */
export const binAndSampleCases: Array<DataEvalCase<input<typeof TransformSchema>>> = [
  {
    id: 'T015',
    task: '各 region 将 sales 在 [0,100] 分成目标 5 桶，不修整边界。两边写 lo、hi，每桶交易笔数写 n。',
    expected: {
      kind: 'bin',
      params: {
        groupBy: ['region'],
        field: 'sales',
        extent: [0, 100],
        count: 5,
        nice: false,
        startField: 'lo',
        endField: 'hi',
        metrics: [
          {
            kind: 'count',
            as: 'n',
          },
        ],
      },
    },
  },
  {
    id: 'T016',
    task: '将 sales 每 5 个数据单位划一桶。',
    expected: {
      kind: 'bin',
      params: {
        field: 'sales',
        step: 5,
      },
    },
  },
  {
    id: 'T017',
    task: '将 sales 按内部切点 5、12、20 分桶。',
    expected: {
      kind: 'bin',
      params: {
        field: 'sales',
        thresholds: [5, 12, 20],
      },
    },
  },
  {
    id: 'T018',
    task: '各 region 在 [0,100] 等距取 32 个位置估计 sales 的概率密度，固定带宽 2。位置写 x，密度写 d。',
    expected: {
      kind: 'density',
      params: {
        groupBy: ['region'],
        field: 'sales',
        extent: [0, 100],
        sampleCount: 32,
        bandwidth: {
          kind: 'value',
          value: 2,
        },
        xAs: 'x',
        densityAs: 'd',
      },
    },
  },
  {
    id: 'T019',
    task: '对 sales 估计概率密度，明确采用 Silverman 带宽规则；位置写 x，密度写 d。',
    expected: {
      kind: 'density',
      params: {
        field: 'sales',
        bandwidth: {
          kind: 'silverman',
        },
        xAs: 'x',
        densityAs: 'd',
      },
    },
  },
  {
    id: 'T020',
    task: '各 region 用二次回归拟合 sales 随 day 的变化，在 [1,30] 取 16 个点；采样位置写 when，预测值写 estimate。',
    expected: {
      kind: 'smooth',
      params: {
        groupBy: ['region'],
        x: 'day',
        y: 'sales',
        method: {
          kind: 'quadratic',
        },
        extent: [1, 30],
        sampleCount: 16,
        xAs: 'when',
        yAs: 'estimate',
      },
    },
  },
  {
    id: 'T021',
    task: '使用注册的 trim-tail 数据操作，原样传入 tails 为 [0.1,0.9]、flags 为含 keep:null 的对象。',
    expected: {
      kind: 'trim-tail',
      params: {
        tails: [0.1, 0.9],
        flags: {
          keep: null,
        },
      },
    },
  },
];
