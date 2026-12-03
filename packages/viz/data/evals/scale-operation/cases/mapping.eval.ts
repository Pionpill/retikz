import type { input } from 'zod';

import type { ScaleOperationSchema } from '../../../src';
import type { DataEvalCase } from '../../create-suite';

/** 自然语言任务及独立参考配置 */
export const mappingCases: Array<DataEvalCase<input<typeof ScaleOperationSchema>>> = [
  {
    id: 'L001',
    task: '采用已注册的 linear 映射，把输入 0 到 100 对应到输出 1 到 0，保留反向范围。',
    expected: {
      type: 'linear',
      domain: [0, 100],
      range: [1, 0],
    },
    contrastId: 'L002',
  },
  {
    id: 'L002',
    task: '采用已注册的 linear 映射，把输入 1 到 0 对应到输出 0 到 100，保留反向输入。',
    expected: {
      type: 'linear',
      domain: [1, 0],
      range: [0, 100],
    },
    contrastId: 'L001',
  },
  {
    id: 'L003',
    task: '采用已注册的 linear 映射，由样本决定输入域，输出 10 到 20。',
    expected: {
      type: 'linear',
      range: [10, 20],
    },
  },
  {
    id: 'L004',
    task: '采用已注册的 ordinal 映射，让 low、high 依次对应冷、热两个字符串。',
    expected: {
      type: 'ordinal',
      domain: ['low', 'high'],
      range: ['冷', '热'],
    },
  },
  {
    id: 'L005',
    task: '仅指定已注册的 time 映射，输入输出范围都由宿主提供。',
    expected: {
      type: 'time',
    },
  },
  {
    id: 'L006',
    task: '注册的 flags 映射将 false、true、null 依次映为 0、1、-1；按定义传入 options 为含 strict:true 的对象。',
    expected: {
      type: 'flags',
      domain: [false, true, null],
      range: [0, 1, -1],
      params: {
        options: {
          strict: true,
        },
      },
    },
  },
  {
    id: 'L007',
    task: '已注册 calibrated 映射要求在参数中原样传递 unit 为 ms、gain 为 2、enabled 为 false、missing 为 null，以及 knots 为 [0,3]。不覆盖输入域或输出范围。',
    expected: { type: 'calibrated', params: { unit: 'ms', gain: 2, enabled: false, missing: null, knots: [0, 3] } },
  },
];
