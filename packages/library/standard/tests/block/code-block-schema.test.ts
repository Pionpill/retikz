import { describe, expect, it } from 'vitest';
import { literal } from 'zod';

import * as Standard from '../../src/block';

describe('代码内容 Source 契约', () => {
  it('往返订购共享事实，而无需具体化演示或默认值', () => {
    const method = {
      id: 'find',
      name: 'find',
      signature: { parameters: [{ name: 'id', typeText: 'string' }] },
      logic: { body: { kind: 'steps', steps: ['Read', 'Return'] } },
    };

    expect(Standard.CodeMethodSchema.parse(JSON.parse(JSON.stringify(method)))).toEqual(method);
    expect(Standard.CodeSignatureSchema.parse({})).toEqual({});
    expect(Standard.CodeSignatureSchema.parse({ parameters: [] })).toEqual({ parameters: [] });
    expect(Standard.CodePropertySchema.parse({ name: 'value' })).toEqual({ name: 'value' });
  });

  it.each([
    { body: { kind: 'steps', steps: [] } },
    { body: { kind: 'steps', steps: [''] } },
    { body: { kind: 'text', text: '' } },
    { body: { kind: 'text', text: 'Read', steps: ['Read'] } },
  ])('拒绝无效逻辑 JSON：%j', value => {
    expect(Standard.CodeLogicSchema.safeParse(value).success).toBe(false);
  });

  it('在组成实体时保留完整的 Block 表面及其宽度约束', () => {
    const schema = Standard.CodeBlockPropsSchema.safeExtend({ namespace: literal('test'), type: literal('service') });
    const source = {
      namespace: 'test',
      type: 'service',
      name: 'Service',
      id: 'service',
      size: { x: { kind: 'fixed', value: 200 } },
      icon: null,
      trail: { type: 'node', position: [0, 0], text: 'service' },
      localNamespace: true,
    };

    expect(schema.parse(source)).toEqual({ ...source, size: { ...source.size, y: { kind: 'content' } } });
    expect(schema.safeParse({ ...source, minWidth: 201 }).success).toBe(false);

    for (const extra of [{ children: [] }, { presentation: {} }, { tokens: {} }, { name: '' }]) {
      expect(schema.safeParse({ ...source, ...extra }).success).toBe(false);
    }
  });

  it('LogicBlockSchema 校验三形态 body、禁止与 body.sections 冲突的分区属性并拒绝非逻辑字段', () => {
    const simple = Standard.createLogicBlock({
      name: 'phase',
      description: 'preparing → committed → closed',
      body: [{ id: 'c', label: 'commit()', value: 'swap current' }],
    });
    expect(Standard.LogicBlockSchema.parse(simple)).toEqual(simple);
    expect(Standard.CodeEntitySchema.parse(simple)).toEqual(simple);

    const grouped = Standard.createLogicBlock({
      name: 'rules',
      body: { sections: [{ title: 'Guard', items: ['check phase'] }] },
    });
    expect(Standard.LogicBlockSchema.parse(grouped)).toEqual(grouped);

    for (const conflict of [
      { sectionIds: { body: 'b' } },
      { sectionTitles: { body: 'Logic' } },
      { sectionFootnotes: { body: 'note' } },
    ]) {
      expect(Standard.LogicBlockSchema.safeParse({ ...grouped, ...conflict }).success).toBe(false);
    }
    for (const foreign of [{ templates: ['T'] }, { params: ['x'] }, { returns: 'void' }]) {
      expect(Standard.LogicBlockSchema.safeParse({ ...simple, ...foreign }).success).toBe(false);
    }
  });
});
