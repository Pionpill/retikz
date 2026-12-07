import type { IRScene } from '@retikz/core';
import { CompositeBaseSchema, defineComposite } from '@retikz/core';
import { expect, it, vi } from 'vitest';
import { boolean, literal } from 'zod';

import { ReconcilerMode, SceneReconciler } from '../../src';
import type { SceneCommit } from '../../src';

it('分组平移只提交自身属性，不重新发送组内图元', () => {
  const messages: Array<SceneCommit> = [];
  const session = new SceneReconciler(
    {},
    {
      mode: ReconcilerMode.Incremental,
      target: {
        prepare: message => {
          messages.push(message);
          return { commit: () => undefined, rollback: () => undefined, dispose: () => undefined };
        },
      },
    },
  );
  session.mount({
    type: 'scene',
    version: 1,
    viewBox: { x: 0, y: 0, width: 100, height: 100 },
    children: [{ type: 'scope', id: 'group', children: [{ type: 'node', id: 'child', style: { fill: 'red' } }] }],
  });
  session.update({
    patched: [
      {
        kind: 'update',
        target: { kind: 'scope', scopeId: session.getScopeId([0]) },
        input: {
          type: 'scope',
          id: 'group',
          transforms: [{ kind: 'translate', x: 12, y: 3 }],
        },
      },
    ],
  });
  const [first, next] = messages;
  if (first.kind !== 'snapshot' || next.kind !== 'patch') throw new Error('missing group commit');
  expect(next.patches).toHaveLength(1);
  expect(next.root).toBeUndefined();
  expect(next.patches[0]).toMatchObject({
    kind: 'update',
    identity: first.identities[0].identity,
    primitive: { type: 'group' },
  });
  expect(next.patches[0]).not.toHaveProperty('primitive.children');
});

it('复用已发布输出块后，仍能在局部改色的下一批正确定位插入锚点', () => {
  const messages: Array<SceneCommit> = [];
  const node = (id: string, fill: string) => ({ type: 'node' as const, id, style: { fill } });
  const session = new SceneReconciler(
    {},
    {
      mode: ReconcilerMode.Incremental,
      target: {
        prepare: message => {
          messages.push(message);
          return { commit: () => undefined, rollback: () => undefined, dispose: () => undefined };
        },
      },
    },
  );
  const initial = session.mount({
    type: 'scene',
    version: 1,
    children: Array.from({ length: 40 }, (_, i) => node('n' + i, 'red')),
  });
  expect(initial.compilation.provenance).toBeUndefined();
  const scopeId = session.getScopeId();
  session.update({
    patched: [{ kind: 'update', target: { kind: 'id', scopeId, id: 'n3' }, input: node('n3', 'blue') }],
  });
  session.update({ patched: [{ kind: 'insert', parentId: scopeId, index: 3, elements: [node('new', 'green')] }] });
  const [first, , last] = messages;
  if (first.kind !== 'snapshot' || last.kind !== 'patch') throw new Error('expected structural update');
  expect(last.patches.find(p => p.kind === 'insert')?.before).toEqual(first.identities[3].identity);
});

it.each([
  { order: 'dabc', moves: 1, removals: 0 },
  { order: 'abc', moves: 0, removals: 1 },
  { order: 'bdac', moves: 2, removals: 0 },
  { order: 'dba', moves: 2, removals: 1 },
])('带 key 的生成项变为 $order 时保留身份且只移动必要项', ({ order, moves, removals }) => {
  const component = defineComposite({
    namespace: 'commit-test',
    type: 'ordered',
    schema: CompositeBaseSchema.extend({
      namespace: literal('commit-test'),
      type: literal('ordered'),
      reversed: boolean(),
    }),
    compile: ({ reversed }, ctx) => {
      if (order === 'dabc' && reversed && ctx.canPatch)
        return { patches: [{ kind: 'move', from: { target: 'd' }, to: { target: 'a', position: 'before' } }] };
      const children = Array.from(reversed ? order : 'abcd', key => ({
        type: 'node' as const,
        key,
        id: key,
        style: { fill: key === 'a' ? 'red' : 'blue' },
      }));
      return { children };
    },
  });
  const messages: Array<SceneCommit> = [];
  const session = new SceneReconciler(
    { composites: [component] },
    {
      mode: ReconcilerMode.Incremental,
      target: {
        prepare: message => {
          messages.push(message);
          return { commit: () => undefined, rollback: () => undefined, dispose: () => undefined };
        },
      },
    },
  );
  const input = (reversed: boolean) => ({ namespace: 'commit-test', type: 'ordered', reversed });
  session.mount({ type: 'scene', version: 1, children: [input(false)] });
  session.update({
    patched: [
      { kind: 'update', target: { kind: 'child', scopeId: session.getScopeId(), index: 0 }, input: input(true) },
    ],
  });
  const [first, change] = messages;
  if (first.kind !== 'snapshot' || change.kind !== 'patch') throw new Error('expected incremental commit');
  const initial = first.identities.map(binding => binding.identity);
  const siblings = [...initial];
  expect(change.patches).toHaveLength(moves + removals);
  expect(change.patches.filter(patch => patch.kind === 'move')).toHaveLength(moves);
  for (const patch of change.patches) {
    if (patch.kind !== 'move' && patch.kind !== 'remove') throw new Error('unexpected structural patch');
    const index = siblings.indexOf(patch.identity);
    expect(index).toBeGreaterThanOrEqual(0);
    siblings.splice(index, 1);
    if (patch.kind === 'move') {
      const destination = patch.before ? siblings.indexOf(patch.before) : siblings.length;
      expect(destination).toBeGreaterThanOrEqual(0);
      siblings.splice(destination, 0, patch.identity);
    }
  }
  expect(siblings).toEqual(Array.from(order, key => initial['abcd'.indexOf(key)]));
  session.dispose();
});

it('前插组作为一棵新子树提交，保留原有匿名同级身份；删除不携带下一帧', () => {
  const messages: Array<SceneCommit> = [];
  const session = new SceneReconciler(
    {},
    {
      mode: ReconcilerMode.Incremental,
      target: {
        prepare: message => {
          messages.push(message);
          return { commit: () => undefined, rollback: () => undefined, dispose: () => undefined };
        },
      },
    },
  );
  session.mount({
    type: 'scene',
    version: 1,
    children: [{ type: 'node', position: [50, 0], style: { fill: 'blue' } }],
  });
  const first = messages[0];
  if (first.kind !== 'snapshot') throw new Error('expected mount');
  const original = first.identities[0].identity;
  const scopeId = session.getScopeId();
  session.update({
    patched: [
      {
        kind: 'insert',
        parentId: scopeId,
        index: 0,
        elements: [
          { type: 'scope', id: 'inserted', children: [{ type: 'node', position: [0, 0], style: { fill: 'red' } }] },
        ],
      },
    ],
  });
  const inserted = messages[1];
  if (inserted.kind !== 'patch') throw new Error('expected insertion');
  const inserts = inserted.patches.filter(p => p.kind === 'insert');
  expect(inserts).toHaveLength(1);
  expect(inserts[0].subtree.identities.length).toBeGreaterThan(1);
  expect(inserts[0].before).toEqual(original);
  session.update({ patched: [{ kind: 'remove', target: { kind: 'child', scopeId, index: 0 } }] });
  const removed = messages[2];
  if (removed.kind !== 'patch') throw new Error('expected removal');
  expect(removed.patches.filter(p => p.kind === 'remove')).toEqual([
    { kind: 'remove', identity: inserts[0].subtree.identities[0].identity },
  ]);
});

it('提交目标首次收到完整基线，修改节点时只收到输出补丁', () => {
  const prepare = vi.fn((_commit: SceneCommit) => ({
    commit: () => undefined,
    rollback: () => undefined,
    dispose: () => undefined,
  }));
  const session = new SceneReconciler({}, { mode: ReconcilerMode.Incremental, target: { prepare } });
  const source: IRScene = {
    type: 'scene',
    version: 1,
    children: [
      { type: 'node', id: 'a', position: [0, 0], style: { fill: 'red' } },
      { type: 'node', id: 'b', position: [50, 0], style: { fill: 'blue' } },
    ],
  };
  const mounted = session.mount(source);
  const first = prepare.mock.calls[0][0];
  expect(first.kind).toBe('snapshot');
  if (first.kind !== 'snapshot') throw new Error('missing initial snapshot');
  expect(first.scene).toBe(mounted.compilation.result.scene);
  const before = first.identities[0];
  session.update({
    patched: [
      {
        kind: 'update',
        target: { kind: 'id', scopeId: session.getScopeId(), id: 'a' },
        input: { type: 'node', id: 'a', position: [20, 0], style: { fill: 'red' } },
      },
    ],
  });
  const changed = prepare.mock.calls[1][0];
  expect(changed.kind).toBe('patch');
  if (changed.kind !== 'patch') throw new Error('missing incremental commit');
  expect(changed).not.toHaveProperty('scene');
  expect(changed.baseRevision).toBe(0);
  expect(changed.revision).toBe(1);
  expect(changed.patches.filter(patch => patch.kind === 'update').map(patch => patch.identity)).toEqual([
    before.identity,
  ]);
  expect(changed.root?.layout).toEqual(session.read().compilation.result.scene.layout);
  expect(changed.root?.resources).toBeUndefined();
  expect(changed.root?.animations).toBeUndefined();
  session.updateTarget();
  expect(prepare.mock.calls[2][0]).toEqual({ kind: 'patch', baseRevision: 1, revision: 2, patches: [] });
});
