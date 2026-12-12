import type { IRChild, IRNode, IRScene } from '@retikz/core';
import { CompositeBaseSchema, defineComposite } from '@retikz/core';
import { compileToScene, SceneRuntime } from '@retikz/vanilla';
import { expect, it } from 'vitest';
import { literal } from 'zod';

import { buildElementBatch } from '../../src/container/element-batch';

const scene = (...children: Array<IRChild>): IRScene => ({ type: 'scene', version: 1, children });
const node = (id: string): IRNode => ({ type: 'node', id, position: [0, 0] });
const incremental = { reconciler: { mode: 'incremental' } } as const;

it('多处交错移动只重插两个乱序节点，保留项按新位置更新', () => {
  const before = scene(...['a', 'b', 'c', 'd', 'e'].map(node));
  const after = scene(node('d'), node('a'), node('e'), { ...node('b'), style: { fill: 'red' } }, node('c'));
  const runtime = new SceneRuntime(before, incremental);
  try {
    const batch = buildElementBatch(runtime, before, after);
    expect(batch?.patched).toMatchObject([
      { kind: 'remove', target: { index: 4 } },
      { kind: 'remove', target: { index: 3 } },
      { kind: 'insert', index: 0, elements: [{ id: 'd' }] },
      { kind: 'insert', index: 2, elements: [{ id: 'e' }] },
      { kind: 'update', target: { index: 3 }, input: { id: 'b' } },
    ]);
    runtime.update(batch!);
    expect(runtime.current.compilation.result.scene).toEqual(compileToScene(after).scene);
  } finally {
    runtime.dispose();
  }
});

it('身份区分 key、id、类型和匿名位置，同序与插删两侧均拒绝重复身份', () => {
  const before = scene(
    { ...node('first'), key: 'a' },
    node('a'),
    { type: 'coordinate', id: 'origin', key: 'a', position: [1, 2] },
    { type: 'node', position: [3, 4] },
  );
  const duplicate = scene({ ...node('first'), key: 'a' }, { ...node('second'), key: 'a' });
  const runtime = new SceneRuntime(before, incremental);
  try {
    const after = scene({ ...node('renamed'), key: 'a' }, ...before.children.slice(1));
    expect(buildElementBatch(runtime, before, after)?.patched).toMatchObject([
      { kind: 'update', target: { index: 0 } },
    ]);
    expect(buildElementBatch(runtime, duplicate, duplicate)).toBeUndefined();
    expect(buildElementBatch(runtime, before, duplicate)).toBeUndefined();
    expect(buildElementBatch(runtime, duplicate, before)).toBeUndefined();
    expect(buildElementBatch(runtime, before, { ...after, theme: { name: 'changed' } })).toBeUndefined();
  } finally {
    runtime.dispose();
  }
});

it('含 Composite 的 Scope 不可重插：前移保留旧地址和相对绑定，无法保留时交给整图替换', () => {
  const leaf = defineComposite({
    namespace: 'fixture',
    type: 'prepared',
    schema: CompositeBaseSchema.extend({ namespace: literal('fixture'), type: literal('prepared') }),
    compile: (_node, context) => ({
      children: [{ type: 'node', position: [0, 0], text: String(context.runtimeInput) }],
    }),
  });
  const group: IRChild = {
    type: 'scope',
    key: 'group',
    children: [{ namespace: 'fixture', type: 'prepared', key: 'child' }],
  };
  const before = scene(node('a'), node('b'), group, node('c'));
  const after = scene(group, node('a'), node('b'), node('c'));
  const bindings = (index: number, input: string) => [{ path: ['children', index, 'children', 0], input }];
  const oldInputs = bindings(2, 'old');
  const newInputs = bindings(0, 'new');
  const options = { ...incremental, compile: { composites: [leaf] } };
  const runtime = new SceneRuntime(before, { ...options, bindings: { contributions: [], runtimeInputs: oldInputs } });
  const expected = new SceneRuntime(after, { ...options, bindings: { contributions: [], runtimeInputs: newInputs } });
  try {
    const scopeId = runtime.getScopeId([2], runtime.current);
    const batch = buildElementBatch(runtime, before, after, oldInputs, newInputs);
    expect(batch?.patched).toContainEqual(
      expect.objectContaining({
        kind: 'update',
        target: { kind: 'child', scopeId, index: 0 },
        bindings: [{ path: [], input: 'new' }],
      }),
    );
    runtime.update(batch!);
    expect(runtime.getScopeId([0], runtime.current)).toBe(scopeId);
    expect(runtime.current.compilation.result.scene).toEqual(expected.current.compilation.result.scene);
    expect(buildElementBatch(runtime, after, before, newInputs, oldInputs)).toBeUndefined();
  } finally {
    runtime.dispose();
    expected.dispose();
  }
});
