import { expect, it } from 'vitest';

import {
  BlockSchema,
  BlockPartSchema,
  FunctionBlockSchema,
  blockDefinitions,
  block,
  blockSection,
  blockLogicSection,
  blockField,
  blockHeader,
  blockTitle,
  createFunctionBlock,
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

it('FunctionBlockSchema 校验混合结构化 body 行与多 section 分组，并拒绝非法输入', () => {
  const mixed = createFunctionBlock({
    name: 'resolveNode',
    body: [
      '先合并作用域默认值',
      { id: 'shapeStep', label: 'resolveNodeShape', value: '绑定视觉形状' },
      { id: 'noteStep', value: '省略 label 时保留值与连线 id', direction: 'column' },
      { type: 'node', position: [0, 0], text: 'nested' },
    ],
  });
  expect(FunctionBlockSchema.parse(JSON.parse(JSON.stringify(mixed)))).toEqual(mixed);

  const sectioned = createFunctionBlock({
    name: 'resolveNode',
    body: {
      sections: [
        { id: 's1', title: '1. 颜色', items: ['解析主色与对比文字色'] },
        {
          id: 's2',
          footnote: '注: 源码简化',
          fieldDirection: 'column',
          items: [
            { id: 'shapeField', label: 'resolveNodeShape', value: '绑定形状并折入 scale' },
            { type: 'node', position: [0, 0], text: 'diagram' },
          ],
        },
      ],
    },
  });
  expect(FunctionBlockSchema.parse(JSON.parse(JSON.stringify(sectioned)))).toEqual(sectioned);

  for (const invalidBody of [
    { sections: [] },
    { sections: [{ items: [] }] },
    { sections: [{ title: '空字段', items: [{ label: 'onlyLabel' }] }] },
    { sections: [{ items: ['ok'] }], extra: 1 },
    { sections: [{ title: '', items: ['ok'] }] },
    { sections: [{ footnote: '', items: ['ok'] }] },
    { sections: [{ fieldDirection: 'diagonal', items: ['ok'] }] },
    [{ value: '' }],
    [{ label: '', value: 'ok' }],
    [{ label: 'x', value: 'y', direction: 'diagonal' }],
    [{ label: 'x', value: 'y', extra: 1 }],
    { sections: [{ items: ['ok'], unknownKey: true }] },
  ]) {
    expect(
      FunctionBlockSchema.safeParse({
        namespace: 'standard',
        type: 'functionBlock',
        name: 'bad',
        body: invalidBody,
      }).success,
    ).toBe(false);
  }

  for (const conflictKey of ['sectionIds', 'sectionTitles', 'sectionFootnotes'] as const) {
    const parsed = FunctionBlockSchema.safeParse({
      namespace: 'standard',
      type: 'functionBlock',
      name: 'conflict',
      [conflictKey]: { body: 'x' },
      body: { sections: [{ items: ['ok'] }] },
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(parsed.error.issues[0]?.path).toEqual([conflictKey, 'body']);
  }
});
