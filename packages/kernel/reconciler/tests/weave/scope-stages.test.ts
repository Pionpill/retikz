import type { IRScene, IRScope, IRCoordinate, IRNode } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import { readWeaveCurrent, WeaveManager } from '../../src/weave';
import { compileTestResult } from '../helpers/compilation';

describe('Scope 三层复用', () => {
  it('仅后代布局变化时复用 Scope 解析结果，但重新计算包络', () => {
    const node: IRNode = { type: 'node', id: 'body', position: [0, 0] };
    const scope: IRScope = { type: 'scope', id: 'box', children: [node] };
    const source: IRScene = { type: 'scene', version: 1, children: [scope] };
    const session = new WeaveManager(source);
    const mounted = session.mount();
    const entry = readWeaveCurrent(session.root).children[0];
    if (entry.type !== 'scope') throw new Error('Expected scope');
    const previous = readWeaveCurrent(entry);
    expect(previous.resolve?.value).toBeDefined();
    expect(previous.compile?.value).toBeDefined();
    const moved: IRNode = { ...node, position: [50, 20] };
    const update = session.prepareUpdate({
      operations: [{ kind: 'update', target: { kind: 'id', scopeId: entry.scopeId, id: 'body' }, input: moved }],
    });
    expect(update.compilation.result).toEqual(
      compileTestResult({ ...source, children: [{ ...scope, children: [moved] }] }),
    );
    expect(update.compilation.result).not.toEqual(mounted.compilation.result);
    update.commit();
    update.finish();
    const current = readWeaveCurrent(entry);
    expect(current.resolve?.value).toBe(previous.resolve?.value);
    expect(current.compile?.value).not.toBe(previous.compile?.value);
  });

  it('显式默认变换复用最终包络，外部引用变化重新放置且回滚不污染缓存', () => {
    const scope: IRScope = {
      type: 'scope',
      id: 'box',
      transforms: [{ kind: 'offset-translate', of: 'origin' }],
      children: [{ type: 'node', text: 'A' }],
    };
    const source: IRScene = {
      type: 'scene',
      version: 1,
      children: [{ type: 'coordinate', id: 'origin', position: [10, 20] }, scope],
    };
    const session = new WeaveManager(source);
    const mounted = session.mount();
    const child = readWeaveCurrent(session.root).children[1];
    if (child.type !== 'scope') throw new Error('Expected scope');
    const previous = readWeaveCurrent(child).compile?.value;
    const explicit: IRScope = { ...scope, transforms: [{ kind: 'offset-translate', of: 'origin', offset: [0, 0] }] };
    const equivalent = session.prepareUpdate({
      operations: [
        {
          kind: 'update',
          target: { kind: 'id', scopeId: session.root.scopeId, id: 'box' },
          input: explicit,
        },
      ],
    });
    expect(equivalent.compilation.result).toEqual(mounted.compilation.result);
    equivalent.commit();
    equivalent.finish();
    expect(readWeaveCurrent(child).compile?.value).toBe(previous);
    const moved: IRCoordinate = { type: 'coordinate', id: 'origin', position: [40, 50] };
    const changed = session.prepareUpdate({
      operations: [
        {
          kind: 'update',
          target: { kind: 'id', scopeId: session.root.scopeId, id: 'origin' },
          input: moved,
        },
      ],
    });
    expect(changed.compilation.result).toEqual(compileTestResult({ ...source, children: [moved, explicit] }));
    expect(changed.compilation.result).not.toEqual(mounted.compilation.result);
    changed.rollback();
    expect(readWeaveCurrent(child).compile?.value).toBe(previous);
  });
});

it('只改裁剪时共享已发布子数组；回滚和随后更新子项均不改写旧快照', () => {
  const node: IRNode = { type: 'node', text: 'old' };
  const props = (width: number) => ({
    type: 'scope' as const,
    id: 'box',
    clip: { kind: 'rect', params: { x: -5, y: -5, width, height: 20 } },
  });
  const scene = (width: number, body: IRNode): IRScene => ({
    type: 'scene',
    version: 1,
    children: [{ ...props(width), children: [body, { type: 'node', text: 'sibling', zIndex: -1 }] }],
  });
  const manager = new WeaveManager(scene(50, node));
  const old = manager.mount().compilation.result;
  const initial = old.scene.primitives[0];
  if (initial.type !== 'group') throw new Error('expected group');
  const own = {
    kind: 'update' as const,
    target: { kind: 'scope' as const, scopeId: manager.getScopeId([0]) },
    input: props(10),
  };
  for (const commit of [false, true]) {
    const update = manager.prepareUpdate({ operations: [own] });
    const result = update.compilation.result;
    expect(result).toEqual(compileTestResult(scene(10, node)));
    const group = result.scene.primitives[0];
    if (group.type !== 'group') throw new Error('expected group');
    expect(group.children).toBe(initial.children);
    if (commit) {
      update.commit();
      update.finish();
    } else update.rollback();
  }
  const changed = { ...node, text: 'changed' };
  const edit = manager.prepareUpdate({
    operations: [
      { kind: 'update', target: { kind: 'child', scopeId: manager.getScopeId([0]), index: 0 }, input: changed },
    ],
  });
  expect(edit.compilation.result).toEqual(compileTestResult(scene(10, changed)));
  edit.commit();
  edit.finish();
  const next = manager.prepareUpdate({ operations: [{ ...own, input: props(20) }] });
  expect(next.compilation.result).toEqual(compileTestResult(scene(20, changed)));
  next.rollback();
  expect(old).toEqual(compileTestResult(scene(50, node)));
});
