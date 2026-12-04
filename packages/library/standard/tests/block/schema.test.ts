import { expect, it } from 'vitest';

import {
  BlockSchema,
  BlockPartSchema,
  blockDefinitions,
  block,
  blockSection,
  blockLogicSection,
  blockField,
  blockHeader,
  blockTitle,
} from '../../src/block';

it('仅持久化声明：角色、顺序、显式身份和普通绘图可往返', () => {
  const title = blockTitle({ text: 'T' });
  const drawing = { type: 'node' as const, text: 'slot' };
  const source = block({
    color: 'teal',
    children: [
      blockHeader({ prefix: drawing, children: [title] }),
      blockLogicSection({ id: 'logic', children: [blockField({ value: 'run' })] }),
    ],
  });
  const saved = JSON.parse(JSON.stringify(source));
  expect(saved).toEqual({
    namespace: 'standard',
    type: 'block',
    color: 'teal',
    children: [
      {
        namespace: 'standard',
        type: 'blockHeader',
        prefix: drawing,
        children: [{ namespace: 'standard', type: 'blockTitle', text: 'T' }],
      },
      {
        namespace: 'standard',
        type: 'blockSection',
        title: 'Logic',
        id: 'logic',
        children: [{ namespace: 'standard', type: 'blockField', value: 'run' }],
      },
    ],
  });
  expect(BlockSchema.safeParse(saved).success).toBe(true);
  expect(blockSection({ title: 'Logic' })).toEqual(blockLogicSection());
});
it.each([
  { type: 'blockField' },
  { type: 'blockTitle' },
  { type: 'blockField', value: { type: 'node', text: 'old drawing' } },
  { type: 'blockField', value: { style: {} } },
  { type: 'blockField', value: 'v', labelWidth: 10 },
  { type: 'blockField', value: 'v', columnRatio: [0, 1] },
  { type: 'blockSection', columnRatio: [1] },
  { type: 'blockSection', prefix: { type: 'node' } },
  { type: 'block', role: 'section' },
])('拒绝独立或嵌套的非法组件 %o', props => {
  const child = { namespace: 'standard', ...props };
  expect(BlockPartSchema.safeParse(child).success).toBe(false);
  expect(BlockSchema.safeParse(block({ children: [child] })).success).toBe(false);
});

it.each(blockDefinitions)('按组件类型注册并校验 $type', definition => {
  const literal = { namespace: 'standard', type: definition.type };
  const source =
    definition.type === 'blockField'
      ? { ...literal, value: 'v' }
      : definition.type === 'blockTitle' || definition.type === 'blockDescription'
        ? { ...literal, text: 't' }
        : literal;
  expect(definition.schema.parse(source)).toEqual(source);
  expect(definition.schema.safeParse({ ...source, type: 'node' }).success).toBe(false);
});
