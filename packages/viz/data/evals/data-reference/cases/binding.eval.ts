import type { input } from 'zod';

import type { DataReferenceSchema } from '../../../src';
import type { DataEvalCase } from '../../create-suite';

/** 自然语言任务及独立参考配置 */
export const bindingCases: Array<DataEvalCase<input<typeof DataReferenceSchema>>> = [
  {
    id: 'D001',
    task: '只引用外部订单数据集 orders，不声明字段。',
    expected: {
      reference: 'orders',
    },
  },
  {
    id: 'D002',
    task: '引用 orders，仅声明嵌套字段 customer.level，类型交给数据推断。',
    expected: {
      reference: 'orders',
      model: [
        {
          name: 'customer.level',
        },
      ],
    },
  },
  {
    id: 'D003',
    task: 'orders 中 status 是分类字段，类别依次为 pending、paid、void；不改变行顺序。',
    expected: {
      reference: 'orders',
      model: [
        {
          name: 'status',
          type: 'categorical',
          order: ['pending', 'paid', 'void'],
        },
      ],
    },
  },
  {
    id: 'D004',
    task: 'orders 中 lot 是分类编号，按文本中的数字自然升序排列。',
    expected: {
      reference: 'orders',
      model: [
        {
          name: 'lot',
          type: 'categorical',
          order: 'naturalAscending',
        },
      ],
    },
    contrastId: 'D005',
  },
  {
    id: 'D005',
    task: 'orders 中 lot 是分类编号，按文本中的数字自然降序排列。',
    expected: {
      reference: 'orders',
      model: [
        {
          name: 'lot',
          type: 'categorical',
          order: 'naturalDescending',
        },
      ],
    },
    contrastId: 'D004',
  },
  {
    id: 'D006',
    task: 'orders 中 stamp 明确为时间字段，以 Unix 秒数读取。',
    expected: {
      reference: 'orders',
      model: [
        {
          name: 'stamp',
          type: 'temporal',
          format: 'epochSeconds',
        },
      ],
    },
    contrastId: 'D007',
  },
  {
    id: 'D007',
    task: 'orders 中 stamp 明确为时间字段，以 Unix 毫秒数读取。',
    expected: {
      reference: 'orders',
      model: [
        {
          name: 'stamp',
          type: 'temporal',
          format: 'epochMillis',
        },
      ],
    },
    contrastId: 'D006',
  },
  {
    id: 'D008',
    task: 'orders 依次声明 rate 为百分比文本表示的连续量，price 为数字串表示的连续量。',
    expected: {
      reference: 'orders',
      model: [
        {
          name: 'rate',
          type: 'continuous',
          format: 'percent',
        },
        {
          name: 'price',
          type: 'continuous',
          format: 'numberString',
        },
      ],
    },
  },
  {
    id: 'D009',
    task: 'orders 的 lot 不指定测量类型。使用注册的 ticket 格式读取，按注册的 priority 顺序排列。',
    expected: {
      reference: 'orders',
      model: [
        {
          name: 'lot',
          format: 'ticket',
          order: 'priority',
        },
      ],
    },
  },
  {
    id: 'D010',
    task: 'orders 的 stage 是分类编号，固定类别顺序为 2、1、3，保留数字类型。',
    expected: {
      reference: 'orders',
      model: [
        {
          name: 'stage',
          type: 'categorical',
          order: [2, 1, 3],
        },
      ],
    },
  },
  {
    id: 'D011',
    task: 'orders 的 zone 是分类标签，用注册格式 zone-code 解析，类别按首次出现顺序显式排列。',
    expected: {
      reference: 'orders',
      model: [{ name: 'zone', type: 'categorical', format: 'zone-code', order: 'appearance' }],
    },
  },
  {
    id: 'D012',
    task: 'orders 中依次声明 opened 和 closed 为时间字段，分别按斜杠日期格式和显式 ISO 格式读取。',
    expected: {
      reference: 'orders',
      model: [
        { name: 'opened', type: 'temporal', format: 'slashDate' },
        { name: 'closed', type: 'temporal', format: 'iso' },
      ],
    },
  },
  {
    id: 'D013',
    task: 'orders 的 class 为分类，按类别值升序排列，不使用自然排序。',
    expected: { reference: 'orders', model: [{ name: 'class', type: 'categorical', order: 'ascending' }] },
    contrastId: 'D014',
  },
  {
    id: 'D014',
    task: 'orders 的 class 为分类，按类别值降序排列，不使用自然排序。',
    expected: { reference: 'orders', model: [{ name: 'class', type: 'categorical', order: 'descending' }] },
    contrastId: 'D013',
  },
];
