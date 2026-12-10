import type { input } from 'zod';

import type { GridLayoutSchema } from '../../../src';
import type { LayoutCase } from '../../create-suite';
import { distributionIntent, alignmentIntent } from '../../intent';

const policies = [
  ['G07', 'start', 'end', 'start', 'end', 'start', 'end'],
  ['G08', 'end', 'start', 'end', 'start', 'end', 'start'],
  ['G09', 'center', 'stretch', 'center', 'stretch', 'center', 'stretch'],
  ['G10', 'stretch', 'center', 'stretch', 'center', 'stretch', 'center'],
  ['G11', 'space-between', 'space-evenly', 'start', 'center', 'first-baseline', 'last-baseline'],
  ['G12', 'space-around', 'space-between', 'end', 'start', 'last-baseline', 'first-baseline'],
  ['G13', 'space-evenly', 'space-around', 'center', 'end', 'end', 'stretch'],
] as const;

export const distributionCases: Array<LayoutCase<input<typeof GridLayoutSchema>>> = policies.map(
  ([id, columns, rows, x, selfX, y, selfY]) => ({
    id,
    task: `准备网格模板，显式定义一列和一行，都按自然内容定尺寸。整组列${distributionIntent[columns]}，整组行${distributionIntent[rows]}。槽内默认水平${alignmentIntent[x]}、垂直${alignmentIntent[y]}。唯一示例（原点文字 A）单独水平${alignmentIntent[selfX]}、垂直${alignmentIntent[selfY]}。这些策略即使与默认值相同也显式保留。`,
    expected: {
      namespace: 'layout',
      type: 'gridLayout',
      columns: [{ kind: 'content', mode: 'natural' }],
      rows: [{ kind: 'content', mode: 'natural' }],
      justifyContent: columns,
      alignContent: rows,
      justifyItems: x,
      alignItems: y,
      children: [
        { kind: 'grid', child: { type: 'node', position: [0, 0], text: 'A' }, justifySelf: selfX, alignSelf: selfY },
      ],
    },
    wrong: { justifyContent: rows, alignContent: columns },
  }),
);
