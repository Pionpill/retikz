// @vitest-environment jsdom
import { CompositeBaseSchema, defineComposite } from '@retikz/core';
import type { IRScene } from '@retikz/core';
import { ReconcilerMode, SceneReconciler, SCENE_ROOT_IDENTITY, createSceneIdentity } from '@retikz/reconciler';
import { expect, it } from 'vitest';
import { literal, string } from 'zod';

import { builtinRendererFactory, createRenderTarget } from '../../src/runtime';
import { getRendererExecutor } from '../../src/runtime/renderer';
import { RenderSceneFrame } from '../../src/runtime/scene-frame';

it('分页组件局部替换、重排和失败后的重试保持完整编译画面与未变身份', () => {
  const cell = (key: string, color: string) => ({ type: 'node' as const, key, id: key, style: { fill: color } });
  const component = defineComposite({
    namespace: 'frame',
    type: 'cells',
    schema: CompositeBaseSchema.extend({ namespace: literal('frame'), type: literal('cells'), color: string() }),
    compile: ({ color }, ctx) => {
      if (ctx.canPatch)
        return {
          patches: [
            { kind: 'replace', target: 'c34', content: cell('c34', color) },
            { kind: 'move', from: { target: 'c34' }, to: { target: 'c1', position: 'before' } },
          ],
        };
      const cells = Array.from({ length: 40 }, (_, i) => cell('c' + i, i === 34 ? color : 'gray'));
      if (color !== 'gray') cells.splice(1, 0, ...cells.splice(34, 1));
      return { children: cells };
    },
  });
  const frame = new RenderSceneFrame();
  let reject = false;
  const session = new SceneReconciler(
    { composites: [component] },
    {
      mode: ReconcilerMode.Incremental,
      target: {
        prepare: message => {
          const prepared = frame.prepare(message);
          return {
            commit: () => {
              prepared.commit();
              if (reject) throw new Error('host rejected');
            },
            rollback: prepared.rollback,
            dispose: () => undefined,
          };
        },
      },
    },
  );
  const input = (color: string) => ({ namespace: 'frame', type: 'cells', color });
  const initial = session.mount({ type: 'scene', version: 1, children: [input('gray'), cell('sibling', 'red')] });
  const oldFrame = frame.snapshot!;
  const update = () =>
    session.update({
      patches: [
        { kind: 'update', target: { kind: 'child', scopeId: session.getScopeId(), index: 0 }, input: input('blue') },
      ],
    });
  reject = true;
  expect(update).toThrow();
  expect(frame.snapshot).toBe(oldFrame);
  expect(session.read()).toBe(initial);
  reject = false;
  const result = update();
  expect(frame.snapshot?.scene).toEqual(result.compilation.result.scene);
  expect(frame.snapshot?.topology.at(-1)?.identity).toEqual(oldFrame.topology.at(-1)?.identity);
});

it('SVG 在同批引用新宿主，逆序撤销移动和删除时使用删除当刻的后继', () => {
  const host = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const renderer = builtinRendererFactory({
    backend: 'svg',
    host,
    immutableOptions: { backend: 'svg', idPrefix: 'order' },
  });
  const executor = getRendererExecutor(renderer)!;
  const bind = (id: string) => {
    const identity = createSceneIdentity([id]);
    return { identity, semanticOwner: identity };
  };
  const [b, c, g, n] = ['b', 'c', 'g', 'n'].map(bind);
  const rect = (id: string) => ({ type: 'rect' as const, id, x: 0, y: 0, width: 5, height: 5 });
  const mounted = executor.prepare(
    {
      kind: 'snapshot',
      revision: 0,
      identities: [b, c, g],
      scene: {
        layout: { x: 0, y: 0, width: 50, height: 50 },
        resources: { paints: [], clips: [] },
        animations: [],
        primitives: [rect('b'), rect('c'), { type: 'group', id: 'g', children: [] }],
      },
    },
    {},
    'create',
  );
  mounted.commit();
  const old = Array.from(host.children);
  const token = executor.prepare(
    {
      kind: 'patch',
      baseRevision: 0,
      revision: 1,
      patches: [
        { kind: 'insert', parent: SCENE_ROOT_IDENTITY, subtree: { primitive: rect('n'), identities: [n] } },
        { kind: 'move', identity: n.identity, parent: SCENE_ROOT_IDENTITY, before: b.identity },
        { kind: 'move', identity: c.identity, parent: g.identity },
        { kind: 'remove', identity: b.identity },
      ],
    },
    {},
  );
  expect(Array.from(host.children)).toEqual(old);
  token.commit();
  expect(host.querySelector('[data-retikz-id="g"] [data-retikz-id="c"]')).not.toBeNull();
  token.rollback();
  expect(Array.from(host.children)).toEqual(old);
  expect(executor.read().snapshot.revision).toBe(0);
  token.dispose();
  mounted.dispose();
  executor.dispose();
});

it('根镜头下前插图元并仅更改采样时刻时，图元仍在当前镜头内', () => {
  const host = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  let snapshotAt = 100;
  const target = createRenderTarget({
    backend: 'svg',
    host,
    immutableOptions: { backend: 'svg', idPrefix: 'cam' },
    rendererFactory: builtinRendererFactory,
    configuration: () => ({ animation: { enabled: false, snapshotAt } }),
  });
  const session = new SceneReconciler({}, { mode: ReconcilerMode.Incremental, target: target.target });
  session.mount({
    type: 'scene',
    version: 1,
    viewBox: { x: 0, y: 0, width: 100, height: 100 },
    animations: [
      {
        property: 'viewBox',
        duration: 1000,
        keyframes: [
          { at: 0, value: [0, 0, 100, 100] },
          { at: 1, value: [20, 20, 60, 60] },
        ],
      },
    ],
    children: [{ type: 'node', id: 'a', style: { fill: 'red' } }],
  });
  session.update({
    patches: [
      {
        kind: 'insert',
        parentId: session.getScopeId(),
        index: 0,
        elements: [{ type: 'node', id: 'b', style: { fill: 'blue' } }],
      },
    ],
  });
  const camera = host.querySelector('[data-retikz-id="a"]')!.parentElement!;
  expect(camera).not.toBe(host);
  expect(host.querySelector('[data-retikz-id="b"]')!.parentElement).toBe(camera);
  const before = host.outerHTML;
  snapshotAt = 900;
  session.updateTarget();
  expect(host.outerHTML).not.toBe(before);
  session.dispose();
});

it('移动节点会同步更新依赖连线，保留无关 SVG 宿主', () => {
  const host = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const target = createRenderTarget({
    backend: 'svg',
    host,
    immutableOptions: { backend: 'svg', idPrefix: 'local' },
    rendererFactory: builtinRendererFactory,
    configuration: () => ({}),
  });
  const session = new SceneReconciler({}, { mode: ReconcilerMode.Incremental, target: target.target });
  const source: IRScene = {
    type: 'scene',
    version: 1,
    viewBox: { x: -50, y: -50, width: 250, height: 120 },
    children: [
      { type: 'node', id: 'a', position: [0, 0], style: { fill: 'red' } },
      { type: 'node', id: 'b', position: [100, 0], style: { fill: 'blue' } },
      {
        type: 'path',
        id: 'link',
        children: [
          { type: 'step', kind: 'move', to: { id: 'a' } },
          { type: 'step', kind: 'line', to: { id: 'b' } },
        ],
      },
    ],
  };
  session.mount(source);
  const unchanged = host.querySelector('[data-retikz-id="b"]');
  const path = host.querySelector('path');
  expect(unchanged).not.toBeNull();
  expect(path).not.toBeNull();
  const d = path?.getAttribute('d');
  const result = session.update({
    patches: [
      {
        kind: 'update',
        target: { kind: 'id', scopeId: session.getScopeId(), id: 'a' },
        input: { type: 'node', id: 'a', position: [25, 0], style: { fill: 'red' } },
      },
    ],
  });
  expect(host.querySelector('path')?.getAttribute('d')).not.toBe(d);
  expect(host.querySelector('[data-retikz-id="b"]')).toBe(unchanged);
  expect(target.read().snapshot.scene).toEqual(result.compilation.result.scene);
  session.dispose();
});
