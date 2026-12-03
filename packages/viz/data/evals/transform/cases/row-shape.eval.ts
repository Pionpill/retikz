import type { input } from 'zod';

import type { TransformSchema } from '../../../src';
import type { DataEvalCase } from '../../create-suite';

/** 自然语言任务及独立参考配置 */
export const rowShapeCases: Array<DataEvalCase<input<typeof TransformSchema>>> = [
  {
    id: 'T001',
    task: '按 region、city 两层分组，每组所有行按 sales 从大到小排列，不减少记录。',
    expected: {
      kind: 'sort',
      params: {
        groupBy: ['region', 'city'],
        field: 'sales',
        order: 'descending',
      },
    },
  },
  {
    id: 'T002',
    task: '各 region 只输出一行：将最大的 sales 保存为 peak。',
    expected: {
      kind: 'summarize',
      params: {
        groupBy: ['region'],
        metrics: [
          {
            kind: 'max',
            field: 'sales',
            as: 'peak',
          },
        ],
      },
    },
    contrastId: 'T003',
  },
  {
    id: 'T003',
    task: '保留各 region 的每条原始记录，用组统计指标（不选代表行）将最大的 sales 附在每行的 peak。',
    expected: {
      kind: 'annotate',
      params: {
        groupBy: ['region'],
        metrics: [
          {
            kind: 'max',
            field: 'sales',
            as: 'peak',
          },
        ],
      },
    },
    contrastId: 'T002',
  },
  {
    id: 'T004',
    task: '每个 region 按极值取行（不用前 N 名表达），只留下 sales 最大的那条原始门店记录。',
    expected: {
      kind: 'select',
      params: {
        groupBy: ['region'],
        selector: {
          kind: 'max',
          by: 'sales',
        },
      },
    },
  },
  {
    id: 'T005',
    task: '每个 region 保留 sales 最低的三行，同分全保留，名次写 position。',
    expected: {
      kind: 'select',
      params: {
        groupBy: ['region'],
        selector: {
          kind: 'bottom',
          by: 'sales',
          n: 3,
          tie: 'all',
        },
        rankAs: 'position',
      },
    },
  },
  {
    id: 'T006',
    task: '不删除门店记录，每个 region 按极值选 sales 最高的一行（不用前 N 名表达），把该行的 sales 回填到每行的 winner；并列取最后一条。',
    expected: {
      kind: 'annotate',
      params: {
        groupBy: ['region'],
        selectors: [
          {
            selector: {
              kind: 'max',
              by: 'sales',
              tie: 'last',
            },
            as: 'winner',
          },
        ],
      },
    },
  },
  {
    id: 'T007',
    task: '每个 region 输出一对端点。按现有顺序取首尾门店，分别将 store 写入 sourceId 和 targetId；用尾行 sales 减首行 sales 写 delta，并把带非负前缀 + 的文本写 caption。',
    expected: {
      kind: 'relate',
      params: {
        groupBy: ['region'],
        source: {
          selector: {
            kind: 'first',
          },
          fields: {
            id: 'store',
          },
        },
        target: {
          selector: {
            kind: 'last',
          },
          fields: {
            id: 'store',
          },
        },
        measures: [
          {
            op: 'difference',
            field: 'sales',
            as: 'delta',
            labelAs: 'caption',
            labelPrefix: '+',
          },
        ],
      },
    },
  },
  {
    id: 'T022',
    task: '各 region 先按 sales 排名，再用最前一条的 sales 注解为 v，并列选先出现的。保留前 N 名的声明方式，所有原行都保留。',
    expected: {
      kind: 'annotate',
      params: {
        groupBy: ['region'],
        selectors: [{ selector: { kind: 'top', by: 'sales', n: 1, tie: 'first' }, as: 'v' }],
      },
    },
    contrastId: 'T023',
  },
  {
    id: 'T023',
    task: '各 region 先按 sales 排名，再用最后一名的 sales 注解为 v，并列选先出现的。保留后 N 名的声明方式，所有原行都保留。',
    expected: {
      kind: 'annotate',
      params: {
        groupBy: ['region'],
        selectors: [{ selector: { kind: 'bottom', by: 'sales', n: 1, tie: 'first' }, as: 'v' }],
      },
    },
    contrastId: 'T022',
  },
  {
    id: 'T024',
    task: '每个 region 取 sales 最小值所在的行，不用前后 N 名表达；并列取最后出现的，将该行 sales 回填到所有行的 v。',
    expected: {
      kind: 'annotate',
      params: { groupBy: ['region'], selectors: [{ selector: { kind: 'min', by: 'sales', tie: 'last' }, as: 'v' }] },
    },
  },
  {
    id: 'T025',
    task: '每个 region 按 day 升序选择第一行，把选中名次写到每行的 v。',
    expected: {
      kind: 'annotate',
      params: {
        groupBy: ['region'],
        selectors: [{ selector: { kind: 'first', orderBy: [{ field: 'day', order: 'ascending' }] }, as: 'v' }],
      },
    },
    contrastId: 'T026',
  },
  {
    id: 'T026',
    task: '每个 region 按 day 升序选择最后一行，把选中名次写到每行的 v。',
    expected: {
      kind: 'annotate',
      params: {
        groupBy: ['region'],
        selectors: [{ selector: { kind: 'last', orderBy: [{ field: 'day', order: 'ascending' }] }, as: 'v' }],
      },
    },
    contrastId: 'T025',
  },
  {
    id: 'T027',
    task: '每个 region 按 day 升序选择第三行，把选中名次写到每行的 v。',
    expected: {
      kind: 'annotate',
      params: {
        groupBy: ['region'],
        selectors: [{ selector: { kind: 'nth', index: 2, orderBy: [{ field: 'day', order: 'ascending' }] }, as: 'v' }],
      },
    },
  },
  {
    id: 'T035',
    task: '将全部记录按 sales 从小到大排列，显式保留空分组列表和排序方向。',
    expected: { kind: 'sort', params: { field: 'sales', groupBy: [], order: 'ascending' } },
  },
];
