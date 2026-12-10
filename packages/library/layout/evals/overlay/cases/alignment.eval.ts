import type { input } from 'zod';

import type { OverlayLayoutSchema } from '../../../src';
import type { LayoutCase } from '../../create-suite';
import { alignmentIntent } from '../../intent';

const policies = [
  ['O07', 'start', 'end', 'first-baseline', 'last-baseline', 'start'],
  ['O08', 'end', 'start', 'last-baseline', 'first-baseline', 'end'],
  ['O09', 'center', 'stretch', 'start', 'end', 'center'],
  ['O10', 'stretch', 'center', 'end', 'start', 'stretch'],
  ['O11', 'start', 'center', 'center', 'stretch', 'end'],
  ['O12', 'end', 'stretch', 'stretch', 'center', 'start'],
] as const;

export const alignmentCases: Array<LayoutCase<input<typeof OverlayLayoutSchema>>> = policies.map(
  ([id, x, selfX, y, selfY, positionedY]) => ({
    id,
    optionalDefaults: ['aligned-first-item'],
    task: `叠层默认水平${alignmentIntent[x]}、垂直${alignmentIntent[y]}。依次叠放两个原点文字节点：A 使用默认的容器对齐模式，单独水平${alignmentIntent[selfX]}、垂直${alignmentIntent[selfY]}；B 定位在内容区 (6,9)，槽内水平${alignmentIntent[selfX]}、垂直${alignmentIntent[positionedY]}。显式写出上述对齐策略，不另设锚点。`,
    expected: {
      namespace: 'layout',
      type: 'overlayLayout',
      justifyItems: x,
      alignItems: y,
      children: [
        { kind: 'overlay', child: { type: 'node', position: [0, 0], text: 'A' }, justifySelf: selfX, alignSelf: selfY },
        {
          kind: 'overlay',
          child: { type: 'node', position: [0, 0], text: 'B' },
          placement: { kind: 'positioned', at: { x: 6, y: 9 } },
          justifySelf: selfX,
          alignSelf: positionedY,
        },
      ],
    },
    wrong: { alignItems: selfY },
  }),
);
