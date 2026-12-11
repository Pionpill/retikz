import type { input } from 'zod';

import type { FlexLayoutSchema } from '../../../src';
import type { LayoutCase } from '../../create-suite';
import { distributionIntent, alignmentIntent } from '../../intent';

const policies = [
  ['F08', 'start', 'end', 'start', 'end'],
  ['F09', 'end', 'start', 'end', 'start'],
  ['F10', 'center', 'stretch', 'center', 'stretch'],
  ['F11', 'space-between', 'space-around', 'stretch', 'center'],
  ['F12', 'space-around', 'space-evenly', 'first-baseline', 'last-baseline'],
  ['F13', 'space-evenly', 'space-between', 'last-baseline', 'first-baseline'],
  ['F14', 'start', 'center', 'center', 'start'],
] as const;

/** 同一容器内区分行内、行间、子项缺省和局部覆盖。 */
export const distributionCases: Array<LayoutCase<input<typeof FlexLayoutSchema>>> = policies.map(
  ([id, main, lines, items, self]) => ({
    id,
    task: `为一组可换行标签显式设置横向正序、正常换行。每行里的项目${distributionIntent[main]}；多行在交叉轴上${distributionIntent[lines]}。各项默认${alignmentIntent[items]}，唯一示例标签（原点文字 A）单独${alignmentIntent[self]}。即使与默认值相同也写出要求的策略。`,
    expected: {
      namespace: 'layout',
      type: 'flexLayout',
      direction: 'row',
      wrap: 'wrap',
      justifyContent: main,
      alignContent: lines,
      alignItems: items,
      children: [{ kind: 'flex', child: { type: 'node', position: [0, 0], text: 'A' }, alignSelf: self }],
    },
    wrong: { justifyContent: main === 'space-around' ? 'space-evenly' : 'space-around' },
  }),
);
