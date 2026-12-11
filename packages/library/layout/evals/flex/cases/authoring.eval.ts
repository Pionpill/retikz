import type { input } from 'zod';

import type { FlexLayoutSchema } from '../../../src';
import type { LayoutCase } from '../../create-suite';

const base = { namespace: 'layout', type: 'flexLayout' } as const;
const label = { kind: 'flex', child: { type: 'node', text: 'A', position: [0, 0] } } as const satisfies NonNullable<
  input<typeof FlexLayoutSchema>['children']
>[number];
export const cases: Array<LayoutCase<input<typeof FlexLayoutSchema>>> = [
  {
    id: 'F15',
    task: '为单行工具栏显式禁止折行，超出的绘制仍可见。宽度固定 80；原点文字节点 A、B 按此顺序排列，初始份额分别为 30 和 60。A 只吸收余量不收缩（权重 1、0），B 只收缩不增长（权重 0、2）。即使是默认值也显式保存这些策略。',
    expected: {
      ...base,
      size: { x: { kind: 'fixed', value: 80 } },
      wrap: 'nowrap',
      overflow: 'visible',
      children: [
        { ...label, basis: 30, grow: 1, shrink: 0 },
        { kind: 'flex', child: { type: 'node', position: [0, 0], text: 'B' }, basis: 60, grow: 0, shrink: 2 },
      ],
    },
    wrong: { wrap: 'wrap' },
  },
  {
    id: 'F01',
    task: '创建纵向 Flex，排不下时换列。上下相隔 4，左右相隔 12。',
    expected: { ...base, direction: 'column', wrap: 'wrap', gap: { row: 4, column: 12 } },
    wrong: { gap: { row: 12, column: 4 } },
  },
  {
    id: 'F02',
    task: '创建横向逆序 Flex，反向换行；同一行仅在项目之间均分余量，各行与上下边界的空隙都一样。各项按首行基线对齐。',
    expected: {
      ...base,
      direction: 'row-reverse',
      wrap: 'wrap-reverse',
      justifyContent: 'space-between',
      alignContent: 'space-evenly',
      alignItems: 'first-baseline',
    },
    wrong: { justifyContent: 'space-evenly', alignContent: 'space-between' },
  },
  {
    id: 'F03',
    task: 'Flex 使用默认方向，不另写方向。仅放原点文字节点 A，其子项标识 label。初始主轴份额 18，增长权重 2，不收缩，份额限于 8 至 40，单独按末行基线对齐，四边外距统一写为 3。',
    expected: {
      ...base,
      children: [
        {
          ...label,
          key: 'label',
          basis: 18,
          grow: 2,
          shrink: 0,
          min: 8,
          max: 40,
          alignSelf: 'last-baseline',
          margin: 3,
        },
      ],
    },
    wrong: { alignItems: 'last-baseline' },
  },
  {
    id: 'F04',
    optionalDefaults: ['empty-children'],
    task: '空 Flex 的场景声明地址是 banner，同级复用标识是 header。只绘制且不响应指针。宽度依父级填充，限于 20 至 90；高度按内容，限于 5 至 30。裁掉越界内容。内距保留分层配置：统一 2，水平 4，垂直 6，右边单独 8。',
    expected: {
      ...base,
      id: 'banner',
      key: 'header',
      paintOnly: true,
      pointerEvents: 'none',
      size: { x: { kind: 'fill', min: 20, max: 90 }, y: { kind: 'content', min: 5, max: 30 } },
      overflow: 'clip',
      padding: { default: 2, x: 4, y: 6, right: 8 },
    },
    wrong: { key: 'banner', id: 'header' },
  },
  {
    id: 'F05',
    optionalDefaults: ['empty-children'],
    task: '仅建一个空 Flex，方向、换行和尺寸一律留给默认配置。',
    expected: base,
    wrong: { direction: 'column' },
  },
  {
    id: 'F06',
    task: 'Flex 从下往上排，容器高度固定 60，行列间距都是 5。原点文字节点 A 显式按内容确定初始主轴份额。',
    expected: {
      ...base,
      direction: 'column-reverse',
      size: { y: { kind: 'fixed', value: 60 } },
      gap: 5,
      children: [{ ...label, basis: 'content' }],
    },
    wrong: { direction: 'column' },
  },
  {
    id: 'F07',
    task: 'Flex 横向内容宽度在 1 至 50 之间，高度填充父级并限于 2 至 70。内距只指定左 3、上 4、下 5。',
    expected: {
      ...base,
      size: { x: { kind: 'content', min: 1, max: 50 }, y: { kind: 'fill', min: 2, max: 70 } },
      padding: { left: 3, top: 4, bottom: 5 },
    },
    wrong: { size: { x: { kind: 'fill', min: 1, max: 50 }, y: { kind: 'content', min: 2, max: 70 } } },
  },
];
