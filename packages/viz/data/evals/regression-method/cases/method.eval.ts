import type { input } from 'zod';

import type { RegressionMethodSchema } from '../../../src';
import type { DataEvalCase } from '../../create-suite';

/** 自然语言任务及独立参考配置 */
export const methodCases: Array<DataEvalCase<input<typeof RegressionMethodSchema>>> = [
  {
    id: 'M001',
    task: '使用自动择优拟合，不设置方法参数。',
    expected: {
      kind: 'auto',
    },
  },
  {
    id: 'M002',
    task: '使用线性拟合，不设置方法参数。',
    expected: {
      kind: 'linear',
    },
  },
  {
    id: 'M003',
    task: '使用二次拟合，不设置方法参数。',
    expected: {
      kind: 'quadratic',
    },
  },
  {
    id: 'M004',
    task: '使用多项式拟合，不设置方法参数。',
    expected: {
      kind: 'polynomial',
    },
  },
  {
    id: 'M005',
    task: '使用对数拟合，不设置方法参数。',
    expected: {
      kind: 'logarithmic',
    },
  },
  {
    id: 'M006',
    task: '使用指数拟合，不设置方法参数。',
    expected: {
      kind: 'exponential',
    },
  },
  {
    id: 'M007',
    task: '使用幂函数拟合，不设置方法参数。',
    expected: {
      kind: 'power',
    },
  },
  {
    id: 'M008',
    task: '使用已注册 robust-fit，按该方法约定原样传入 tuning 为含 cutoff:2 和 weights:[1,0.5] 的对象。',
    expected: {
      kind: 'robust-fit',
      tuning: {
        cutoff: 2,
        weights: [1, 0.5],
      },
    },
  },
  {
    id: 'M009',
    task: '已注册 trimmed-fit 要求直接传递 loss 为 huber、iterations 为 4、center 为 false、missing 为 null。',
    expected: { kind: 'trimmed-fit', loss: 'huber', iterations: 4, center: false, missing: null },
  },
];
