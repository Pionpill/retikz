import type { input } from 'zod';

import type { DataTransformDeclarationSchema } from '../../../src';
import type { DataEvalCase } from '../../create-suite';

/** 自然语言任务及独立参考配置 */
export const executionCases: Array<DataEvalCase<input<typeof DataTransformDeclarationSchema>>> = [
  {
    id: 'E001',
    task: '按 sales 排序，沿用上层执行设置，不建立局部覆盖。',
    expected: {
      operation: {
        kind: 'sort',
        params: {
          field: 'sales',
        },
      },
    },
  },
  {
    id: 'E002',
    task: '按 sales 排序，当前步骤只用内置执行，不改 provider 名称。',
    expected: {
      operation: {
        kind: 'sort',
        params: {
          field: 'sales',
        },
      },
      dataExecution: {
        mode: 'builtin',
      },
    },
  },
  {
    id: 'E003',
    task: '按 sales 排序，只交给外部 warehouse 运行，排序本身仍是内置操作。',
    expected: {
      operation: {
        kind: 'sort',
        params: {
          field: 'sales',
        },
      },
      dataExecution: {
        mode: 'external',
        external: 'warehouse',
      },
    },
    contrastId: 'E004',
  },
  {
    id: 'E004',
    task: '按 sales 排序，允许混合执行，外部提供方为 warehouse。',
    expected: {
      operation: {
        kind: 'sort',
        params: {
          field: 'sales',
        },
      },
      dataExecution: {
        mode: 'hybrid',
        external: 'warehouse',
      },
    },
    contrastId: 'E003',
  },
  {
    id: 'E005',
    task: '按 sales 排序，只把外部提供方改为 archive，模式继续继承。',
    expected: {
      operation: {
        kind: 'sort',
        params: {
          field: 'sales',
        },
      },
      dataExecution: {
        external: 'archive',
      },
    },
  },
  {
    id: 'E006',
    task: '调用已注册的 mask-id 操作，配置 field 为 id，不覆盖执行策略。',
    expected: {
      operation: {
        kind: 'mask-id',
        params: {
          field: 'id',
        },
      },
    },
  },
];
