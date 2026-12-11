import type { input } from 'zod';

import type { GridLayoutSchema } from '../../../src';
import type { LayoutCase } from '../../create-suite';

const base = { namespace: 'layout', type: 'gridLayout' } as const;
const fixed = { kind: 'fixed', value: 20 } as const;
const node = { kind: 'grid', child: { type: 'node', position: [0, 0], text: 'A' } } as const satisfies NonNullable<
  input<typeof GridLayoutSchema>['children']
>[number];
const placed = { ...node, column: { start: 1, span: 2 }, row: { start: 0, span: 1 } };
export const cases: Array<LayoutCase<input<typeof GridLayoutSchema>>> = [
  {
    id: 'G14',
    task: '网格唯一显式列的下限取最小内容贡献，上限取自然内容贡献。自动放置先填一行再换行，禁止显式项目重叠，越界绘制可见。显式保留这三项策略。',
    expected: {
      ...base,
      columns: [
        { kind: 'minmax', min: { kind: 'content', mode: 'minimum' }, max: { kind: 'content', mode: 'natural' } },
      ],
      autoFlow: 'row',
      overlap: 'reject',
      overflow: 'visible',
    },
    wrong: {
      columns: [
        { kind: 'minmax', min: { kind: 'content', mode: 'natural' }, max: { kind: 'content', mode: 'minimum' } },
      ],
    },
  },
  {
    id: 'G15',
    task: '一列网格：该列从 0 起增长，最多取最小内容宽度。超出容器的绘制裁掉；原点文字 A 放到第 10000 行，显式只占一行。',
    expected: {
      ...base,
      columns: [{ kind: 'minmax', min: { kind: 'fixed', value: 0 }, max: { kind: 'content', mode: 'minimum' } }],
      overflow: 'clip',
      children: [{ ...node, row: { start: 9999, span: 1 } }],
    },
    wrong: { children: [{ ...node, row: { start: 9998, span: 1 } }] },
  },
  {
    id: 'G01',
    task: '网格显式设三列，各宽 20。在第一行从第二列起跨两列放一个原点文字节点 A；显式写出两个方向的跨度。',
    expected: { ...base, columns: [fixed, fixed, fixed], children: [placed] },
    wrong: { children: [{ ...placed, column: { start: 2, span: 2 } }] },
  },
  {
    id: 'G02',
    task: '网格宽度固定 180。显式列依次为固定 20、最小内容宽、剩余空间的两份。唯一显式行至少为自然内容高度，最多分到剩余空间三份；后续自动创建的列各 14，自动行各 7。自动填放按列推进。',
    expected: {
      ...base,
      size: { x: { kind: 'fixed', value: 180 } },
      columns: [fixed, { kind: 'content', mode: 'minimum' }, { kind: 'fraction', factor: 2 }],
      rows: [{ kind: 'minmax', min: { kind: 'content', mode: 'natural' }, max: { kind: 'fraction', factor: 3 } }],
      implicitColumn: { kind: 'fixed', value: 14 },
      implicitRow: { kind: 'fixed', value: 7 },
      autoFlow: 'column',
    },
    wrong: { implicitRow: { kind: 'fixed', value: 14 }, implicitColumn: { kind: 'fixed', value: 7 } },
  },
  {
    id: 'G03',
    task: '一列固定宽 20 的网格，列间隔 8、行间隔 3。列组整体居中，行组靠末端。各项默认水平靠起点、垂直拉伸；原点文字节点 A 单独水平靠末端、垂直按首行基线。',
    expected: {
      ...base,
      columns: [fixed],
      columnGap: 8,
      rowGap: 3,
      justifyContent: 'center',
      alignContent: 'end',
      justifyItems: 'start',
      alignItems: 'stretch',
      children: [{ ...node, justifySelf: 'end', alignSelf: 'first-baseline' }],
    },
    wrong: { columnGap: 3, rowGap: 8 },
  },
  {
    id: 'G04',
    task: '网格唯一显式列宽下限 12、上限 36，允许两个显式区域重合。将两个原点文字节点 A 依次放到第一行第一列，子项标识依次为 back、front，不另设跨度。',
    expected: {
      ...base,
      columns: [{ kind: 'minmax', min: { kind: 'fixed', value: 12 }, max: { kind: 'fixed', value: 36 } }],
      overlap: 'allow',
      children: ['back', 'front'].map(key => ({ ...node, key, column: { start: 0 }, row: { start: 0 } })),
    },
    wrong: { overlap: 'reject' },
  },
  {
    id: 'G05',
    task: '一列宽 20 的网格，原点文字节点 A 自动寻找能跨两行的位置，不锁定起始行或列。',
    expected: { ...base, columns: [fixed], children: [{ ...node, row: { span: 2 } }] },
    wrong: { children: [{ ...node, row: { start: 0, span: 2 } }] },
  },
  {
    id: 'G06',
    task: '唯一一列最窄 20、最宽取自然内容宽。无需任何显式行；仅为该列指定约束。',
    expected: { ...base, columns: [{ kind: 'minmax', min: fixed, max: { kind: 'content', mode: 'natural' } }] },
    wrong: { columns: [{ kind: 'minmax', min: fixed, max: { kind: 'content', mode: 'minimum' } }] },
  },
];
