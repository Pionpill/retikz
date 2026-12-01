import type { IRScene, IRScope, IRCoordinate, IRNode, IRPath } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import { readWeaveCurrent, WeaveManager } from '../../src/weave';
import { compileTestResult } from '../helpers/compilation';

describe('Scope 三层复用', () => {
  it('动画更新保留布局与裁剪，随后改变裁剪只替换裁剪资源', () => {
    const scope: IRScope = {
      type: 'scope',
      id: 'box',
      boundingShape: 'circle',
      clip: { kind: 'rect', params: { x: 0, y: 0, width: 40, height: 40 } },
      children: [{ type: 'node', text: 'A' }],
    };
    const source: IRScene = { type: 'scene', version: 1, children: [scope] };
    const session = new WeaveManager(source);
    session.mount();
    const entry = readWeaveCurrent(session.root).children[0];
    if (entry.type !== 'scope') throw new Error('Expected scope');
    const animated: IRScope = {
      ...scope,
      animations: [
        {
          property: 'opacity',
          duration: 400,
          keyframes: [
            { at: 0, value: 0 },
            { at: 1, value: 1 },
          ],
        },
      ],
    };
    const clipped: IRScope = { ...animated, clip: { kind: 'rect', params: { x: 0, y: 0, width: 20, height: 20 } } };
    for (const next of [animated, clipped]) {
      const old = readWeaveCurrent(entry).compile!.value;
      const update = session.prepareUpdate({
        patched: [{ kind: 'update', target: { kind: 'id', id: 'box', scopeId: session.root.scopeId }, input: next }],
      });
      expect(update.compilation.result).toEqual(compileTestResult({ ...source, children: [next] }));
      update.commit();
      update.finish();
      const current = readWeaveCurrent(entry).compile!.value;
      expect(current.layout.overall).toBe(old.layout.overall);
      expect(current.emit.clip === old.emit.clip).toBe(next === animated);
      expect(current.emit.overall).not.toBe(old.emit.overall);
    }
  });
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
      patched: [{ kind: 'update', target: { kind: 'id', scopeId: entry.scopeId, id: 'body' }, input: moved }],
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
      patched: [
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
      patched: [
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
    const update = manager.prepareUpdate({ patched: [own] });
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
    patched: [
      { kind: 'update', target: { kind: 'child', scopeId: manager.getScopeId([0]), index: 0 }, input: changed },
    ],
  });
  expect(edit.compilation.result).toEqual(compileTestResult(scene(10, changed)));
  edit.commit();
  edit.finish();
  const next = manager.prepareUpdate({ patched: [{ ...own, input: props(20) }] });
  expect(next.compilation.result).toEqual(compileTestResult(scene(20, changed)));
  next.rollback();
  expect(old).toEqual(compileTestResult(scene(50, node)));
});

it('整数平移复用闭合折线与节点的有序输出，编辑子项后不复用旧内容', () => {
  const path: IRPath = {
    type: 'path',
    zIndex: 2,
    children: [
      { type: 'step', kind: 'move', to: [0, 0] },
      { type: 'step', kind: 'line', to: [80, 0] },
    ],
  };
  const node: IRNode = { type: 'node', position: [10, 5], text: 'A' };
  const props = (x: number): Omit<IRScope, 'children'> => ({ type: 'scope', position: [x, 0] });
  const scene = (x: number, body: IRNode): IRScene => ({
    type: 'scene',
    version: 1,
    children: [{ ...props(x), children: [path, body] }],
  });
  const manager = new WeaveManager(scene(0, node));
  const old = manager.mount().compilation.result;
  const initial = old.scene.primitives[0];
  if (initial.type !== 'group') throw new Error('expected group');
  for (const commit of [false, true]) {
    const update = manager.prepareUpdate({
      patched: [
        {
          kind: 'update',
          target: { kind: 'scope', scopeId: manager.getScopeId([0]) },
          input: props(40),
        },
      ],
    });
    expect(update.compilation.result).toEqual(compileTestResult(scene(40, node)));
    const group = update.compilation.result.scene.primitives[0];
    if (group.type !== 'group') throw new Error('expected group');
    expect(group.children).toBe(initial.children);
    if (commit) {
      update.commit();
      update.finish();
    } else update.rollback();
  }
  const changed = { ...node, text: 'B' };
  const edit = manager.prepareUpdate({
    patched: [
      { kind: 'update', target: { kind: 'child', scopeId: manager.getScopeId([0]), index: 1 }, input: changed },
    ],
  });
  expect(edit.compilation.result).toEqual(compileTestResult(scene(40, changed)));
  edit.commit();
  edit.finish();
  const moved = manager.prepareUpdate({
    patched: [{ kind: 'update', target: { kind: 'scope', scopeId: manager.getScopeId([0]) }, input: props(80) }],
  });
  expect(moved.compilation.result).toEqual(compileTestResult(scene(80, changed)));
  moved.rollback();
  expect(old).toEqual(compileTestResult(scene(0, node)));
});

it('跨组连线与小数端点平移后仍与独立编译一致', () => {
  const scene = (x: number): IRScene => ({
    type: 'scene',
    version: 1,
    children: [
      { type: 'coordinate', id: 'fixed', position: [0, 0] },
      {
        type: 'scope',
        position: [x, 0],
        children: [
          { type: 'node', id: 'moving', position: [10, 0] },
          {
            type: 'path',
            children: [
              { type: 'step', kind: 'move', to: { id: 'fixed' } },
              { type: 'step', kind: 'line', to: [20, 0] },
            ],
          },
          {
            type: 'path',
            children: [
              { type: 'step', kind: 'move', to: [0.1, 0] },
              { type: 'step', kind: 'line', to: [12.345, 0] },
            ],
          },
        ],
      },
      {
        type: 'path',
        children: [
          { type: 'step', kind: 'move', to: { id: 'fixed' } },
          { type: 'step', kind: 'line', to: { id: 'moving' } },
        ],
      },
    ],
  });
  const manager = new WeaveManager(scene(0));
  manager.mount();
  for (const x of [40, 1e12, 0]) {
    const update = manager.prepareUpdate({
      patched: [
        {
          kind: 'update',
          target: { kind: 'scope', scopeId: manager.getScopeId([1]) },
          input: { type: 'scope', position: [x, 0] },
        },
      ],
    });
    expect(update.compilation.result).toEqual(compileTestResult(scene(x)));
    update.commit();
    update.finish();
  }
});
