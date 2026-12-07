import type { Scene, ScenePrimitive } from '@retikz/core';
import { createSceneIdentity } from '@retikz/reconciler';
import type { SceneOutputPatch } from '@retikz/reconciler';
import { expect, it } from 'vitest';

import { RenderSceneFrame } from '../../src/runtime/scene-frame';

const binding = (id: string) => {
  const identity = createSceneIdentity([id]);
  return { identity, semanticOwner: identity };
};
const rect = (id: string): ScenePrimitive => ({ type: 'rect', id, x: 0, y: 0, width: 5, height: 5 });
const group = binding('group');
const root = createSceneIdentity(['root']);
const a = binding('a');
const b = binding('b');
const initial: Scene = {
  layout: { x: 0, y: 0, width: 100, height: 100 },
  primitives: [{ type: 'group', children: [rect('a')] }],
  resources: { paints: [], clips: [] },
  animations: [],
};
const mount = () => {
  const frame = new RenderSceneFrame();
  const first = frame.prepare({ kind: 'snapshot', revision: 0, scene: initial, identities: [group, a] });
  first.commit();
  return { frame, first };
};

it('删除后重用组身份时不沿用已移除子树的候选孩子', () => {
  const { frame } = mount();
  const result = frame.prepare({
    kind: 'patch',
    baseRevision: 0,
    revision: 1,
    patches: [
      { kind: 'remove', identity: a.identity },
      { kind: 'remove', identity: group.identity },
      { kind: 'insert', parent: root, subtree: { primitive: { type: 'group', children: [] }, identities: [group] } },
      { kind: 'insert', parent: group.identity, subtree: { primitive: rect('b'), identities: [b] } },
    ],
  });
  expect(result.snapshot.scene.primitives).toEqual([{ type: 'group', children: [rect('b')] }]);
  expect(result.snapshot.topology.map(n => n.identity)).toEqual([group.identity, b.identity]);
});

it('同批插入可用作后继锚点；组自身更新不替换子项，回滚后可重试', () => {
  const { frame, first } = mount();
  const patches: Array<SceneOutputPatch> = [
    { kind: 'insert', parent: root, subtree: { primitive: rect('b'), identities: [b] } },
    { kind: 'move', identity: a.identity, parent: root, before: b.identity },
    { kind: 'update', ...group, primitive: { type: 'group', transforms: [{ kind: 'translate', x: 12, y: 0 }] } },
  ];
  const update = () => frame.prepare({ kind: 'patch', baseRevision: 0, revision: 1, patches });
  const prepared = update();
  expect(prepared.snapshot.topology.map(node => node.identity)).toEqual([group.identity, a.identity, b.identity]);
  expect(prepared.snapshot.scene.primitives).toEqual([
    { type: 'group', transforms: [{ kind: 'translate', x: 12, y: 0 }], children: [] },
    rect('a'),
    rect('b'),
  ]);
  prepared.commit();
  expect(first.snapshot.scene).toBe(initial);
  expect(first.snapshot.topology).toHaveLength(2);
  prepared.rollback();
  expect(update().snapshot.scene).toEqual(prepared.snapshot.scene);
});

it('拒绝过期版本、重复身份、错父锚点和环；失败后旧基线仍可用', () => {
  const { frame } = mount();
  const update = (patches: Array<SceneOutputPatch>) =>
    frame.prepare({ kind: 'patch', baseRevision: 0, revision: 1, patches });
  expect(() => frame.prepare({ kind: 'patch', baseRevision: 1, revision: 2, patches: [] })).toThrow();
  expect(() =>
    update([{ kind: 'insert', parent: root, subtree: { primitive: rect('b'), identities: [a] } }]),
  ).toThrow();
  expect(() =>
    update([{ kind: 'insert', parent: root, before: a.identity, subtree: { primitive: rect('b'), identities: [b] } }]),
  ).toThrow();
  expect(() => update([{ kind: 'move', identity: group.identity, parent: a.identity }])).toThrow();
  expect(update([{ kind: 'remove', identity: group.identity }]).snapshot.topology).toEqual([]);
});

it('无图元补丁保留内容，根布局、资源和动画可独立替换及清空', () => {
  const { frame, first } = mount();
  const empty = frame.prepare({ kind: 'patch', baseRevision: 0, revision: 1, patches: [] });
  expect(empty.snapshot.scene).toBe(first.snapshot.scene);
  empty.commit();
  const layout = { x: 10, y: 20, width: 120, height: 80 };
  const resources = { paints: [], clips: [] };
  const next = frame.prepare({
    kind: 'patch',
    baseRevision: 1,
    revision: 2,
    patches: [],
    root: { layout, resources, animations: [] },
  });
  expect(next.snapshot.scene.primitives).toBe(initial.primitives);
  expect(next.snapshot.scene.layout).toBe(layout);
  expect(next.snapshot.scene.resources).toBe(resources);
  expect(next.snapshot.scene.animations).toEqual([]);
});
