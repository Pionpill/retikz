import type { IRCoordinate, IRNode, IRScene, IRScope, TextMeasurer } from '@retikz/core';
import { definePath, PathSchema } from '@retikz/core';
import { describe, expect, it } from 'vitest';
import { literal } from 'zod';

import { readWeaveCurrent, WeaveManager } from '../../src/weave';
import { compileTestResult } from '../helpers/compilation';

describe('Node 阶段复用', () => {
  it('继承自动对比色的标签在主体换色后仍按新背景解析', () => {
    const body: IRNode = {
      type: 'node',
      id: 'body',
      label: [{ text: 'label', pin: true }],
      style: { fill: '#000000' },
    };
    const scope: IRScope = {
      type: 'scope',
      defaults: { node: { style: { textColor: 'contrast' } } },
      children: [body],
    };
    const scene: IRScene = { type: 'scene', version: 1, children: [scope] };
    const session = new WeaveManager(scene);
    session.mount();
    const container = readWeaveCurrent(session.root).children[0];
    if (container.type !== 'scope') throw new Error('Expected scope');
    const entry = readWeaveCurrent(container).children[0];
    if (entry.type !== 'node') throw new Error('Expected node');
    expect(readWeaveCurrent(entry).resolve!.value.labels[0].text.color).toBe('#ffffff');
    const next: IRNode = { ...body, style: { fill: '#ffffff' } };
    const update = session.prepareUpdate({
      patched: [{ kind: 'update', target: { kind: 'id', scopeId: container.scopeId, id: 'body' }, input: next }],
    });
    expect(update.compilation.result).toEqual(
      compileTestResult({ ...scene, children: [{ ...scope, children: [next] }] }),
    );
    update.commit();
    update.finish();
    expect(readWeaveCurrent(entry).resolve!.value.labels[0].text.color).toBe('#000000');
  });
  it('换主体颜色与只改一个标签分别保留不受影响的布局和绘制', () => {
    const node: IRNode = {
      type: 'node',
      id: 'a',
      text: 'body',
      position: [10, 20],
      label: [{ text: 'A' }, { text: 'B' }],
    };
    const source: IRScene = { type: 'scene', version: 1, children: [node] };
    const session = new WeaveManager(source);
    session.mount();
    const entry = readWeaveCurrent(session.root).children[0];
    if (entry.type !== 'node') throw new Error('Expected node');
    const recolored: IRNode = {
      ...node,
      style: {
        fill: {
          kind: 'linearGradient',
          angle: 0,
          stops: [
            { offset: 0, color: 'red' },
            { offset: 1, color: 'blue' },
          ],
        },
      },
    };
    const relabeled: IRNode = { ...recolored, label: [{ text: 'A' }, { text: 'C' }] };
    for (const next of [recolored, relabeled]) {
      const old = readWeaveCurrent(entry).compile!.value;
      const update = session.prepareUpdate({
        patched: [{ kind: 'update', target: { kind: 'id', id: 'a', scopeId: session.root.scopeId }, input: next }],
      });
      expect(update.compilation.result).toEqual(compileTestResult({ ...source, children: [next] }));
      update.commit();
      update.finish();
      const current = readWeaveCurrent(entry).compile!.value;
      expect(current.emit.content).toBe(old.emit.content);
      expect(current.emit.labels![0].overall).toBe(old.emit.labels![0].overall);
      if (next === recolored) {
        expect(current.layout.overall).toBe(old.layout.overall);
        expect(current.emit.frame).not.toBe(old.emit.frame);
      } else {
        expect(current.emit.frame).toBe(old.emit.frame);
        expect(current.emit.labels![1].overall).not.toBe(old.emit.labels![1].overall);
      }
    }
  });
  it('标签换边保留文字测量，标签文字变化只重新测量该标签', () => {
    const measured: Array<string> = [];
    const measureText: TextMeasurer = (text, font) => {
      measured.push(text);
      return { width: text.length * font.size, height: font.size, ascent: font.size * 0.8, descent: font.size * 0.2 };
    };
    const node: IRNode = {
      type: 'node',
      id: 'body',
      text: 'body',
      label: [{ text: 'label', position: 'top' }],
    };
    const source: IRScene = { type: 'scene', version: 1, children: [node] };
    const options = { measureText };
    const session = new WeaveManager(source, options);
    session.mount();
    const moved: IRNode = { ...node, label: [{ text: 'label', position: 'bottom' }] };
    measured.length = 0;
    const move = session.prepareUpdate({
      patched: [{ kind: 'update', target: { kind: 'id', scopeId: session.root.scopeId, id: 'body' }, input: moved }],
    });
    expect(measured).toEqual([]);
    expect(move.compilation.result).toEqual(compileTestResult({ ...source, children: [moved] }, options));
    move.commit();
    move.finish();
    const renamed: IRNode = { ...moved, label: [{ text: 'renamed', position: 'bottom' }] };
    measured.length = 0;
    const rename = session.prepareUpdate({
      patched: [{ kind: 'update', target: { kind: 'id', scopeId: session.root.scopeId, id: 'body' }, input: renamed }],
    });
    expect(measured).toEqual(['renamed']);
    expect(rename.compilation.result).toEqual(compileTestResult({ ...source, children: [renamed] }, options));
    rename.rollback();
  });

  it('只改变位置保留正文和形状测量，宽度变化仍重新排版', () => {
    let measurements = 0;
    const measureText: TextMeasurer = (text, font) => {
      measurements++;
      return { width: text.length * font.size, height: font.size, ascent: font.size * 0.8, descent: font.size * 0.2 };
    };
    const node: IRNode = { type: 'node', id: 'body', text: 'body content', position: [0, 0] };
    const source: IRScene = { type: 'scene', version: 1, children: [node] };
    const options = { measureText };
    const session = new WeaveManager(source, options);
    session.mount();
    const entry = readWeaveCurrent(session.root).children[0];
    if (entry.type !== 'node') throw new Error('Expected node');
    const layout = readWeaveCurrent(entry).compile?.value.layout;
    expect(layout?.content).toBeDefined();
    expect(layout?.frame).toBeDefined();
    const beforeMove = measurements;
    const moved: IRNode = { ...node, position: [50, 30] };
    const move = session.prepareUpdate({
      patched: [{ kind: 'update', target: { kind: 'id', scopeId: session.root.scopeId, id: 'body' }, input: moved }],
    });
    expect(measurements).toBe(beforeMove);
    expect(move.compilation.result).toEqual(compileTestResult({ ...source, children: [moved] }, options));
    move.commit();
    move.finish();
    expect(readWeaveCurrent(entry).compile?.value.layout.content).toBe(layout?.content);
    expect(readWeaveCurrent(entry).compile?.value.layout.frame).toBe(layout?.frame);
    const narrower: IRNode = { ...moved, layout: { width: 80 } };
    const beforeResize = measurements;
    const resize = session.prepareUpdate({
      patched: [{ kind: 'update', target: { kind: 'id', scopeId: session.root.scopeId, id: 'body' }, input: narrower }],
    });
    expect(measurements).toBeGreaterThan(beforeResize);
    expect(resize.compilation.result).toEqual(compileTestResult({ ...source, children: [narrower] }, options));
    resize.rollback();
  });

  it('尺寸变化只重算边界消费者，中心锚点结果不变则复用路径', () => {
    const calls = { center: 0, boundary: 0 };
    const paths = (['center', 'boundary'] as const).map(name =>
      definePath({
        name,
        schema: PathSchema.extend({ kind: literal(name) }),
        compile: context => {
          calls[name]++;
          return context.emitStroke();
        },
      }),
    );
    const node: IRNode = { type: 'node', id: 'a', layout: { minimumSize: 40 } };
    const source: IRScene = {
      type: 'scene',
      version: 1,
      children: [
        node,
        {
          type: 'path',
          kind: 'center',
          children: [
            { type: 'step', kind: 'move', to: { id: 'a', anchor: 'center' } },
            { type: 'step', kind: 'line', to: [100, 0] },
          ],
        },
        {
          type: 'path',
          kind: 'boundary',
          children: [
            { type: 'step', kind: 'move', to: { id: 'a' } },
            { type: 'step', kind: 'line', to: [100, 0] },
          ],
        },
      ],
    };
    const session = new WeaveManager(source, { paths });
    session.mount();
    const before = { ...calls };
    const resized: IRNode = { ...node, layout: { minimumSize: 80 } };
    const update = session.prepareUpdate({
      patched: [{ kind: 'update', target: { kind: 'id', scopeId: session.root.scopeId, id: 'a' }, input: resized }],
    });
    expect(calls.center).toBe(before.center);
    expect(calls.boundary).toBe(before.boundary + 1);
    expect(update.compilation.result).toEqual(
      compileTestResult({ ...source, children: [resized, ...source.children.slice(1)] }, { paths }),
    );
    update.rollback();
  });
  it('改色不重复测量正文，并保留后续位置依赖与全量结果一致', () => {
    let measurements = 0;
    const measureText: TextMeasurer = (text, font) => {
      measurements++;
      return { width: text.length * font.size, height: font.size, ascent: font.size * 0.8, descent: font.size * 0.2 };
    };
    const body = {
      type: 'node',
      id: 'body',
      position: { of: 'origin', direction: 'right', distance: 20 },
      text: 'body',
      style: { textColor: 'red' },
    } as const;
    const source: IRScene = {
      type: 'scene',
      version: 1,
      children: [{ type: 'coordinate', id: 'origin', position: [0, 0] }, body],
    };
    const session = new WeaveManager(source, { measureText });
    session.mount();
    const entry = readWeaveCurrent(session.root).children[1];
    if (entry.type !== 'node') throw new Error('Expected node');
    const layout = readWeaveCurrent(entry).compile?.value.layout.overall;
    expect(layout).toBeDefined();
    const before = measurements;
    const repainted = { ...body, style: { textColor: 'blue' } };
    const paint = session.prepareUpdate({
      patched: [
        { kind: 'update', target: { kind: 'id', scopeId: session.root.scopeId, id: 'body' }, input: repainted },
      ],
    });
    expect(measurements).toBe(before);
    expect(paint.compilation.result).toEqual(
      compileTestResult({ ...source, children: [source.children[0], repainted] }, { measureText }),
    );
    paint.commit();
    paint.finish();
    expect(readWeaveCurrent(entry).compile?.value.layout.overall).toBe(layout);
    const origin: IRCoordinate = { type: 'coordinate', id: 'origin', position: [50, 0] };
    const beforeMove = measurements;
    const moved = session.prepareUpdate({
      patched: [{ kind: 'update', target: { kind: 'id', scopeId: session.root.scopeId, id: 'origin' }, input: origin }],
    });
    expect(measurements).toBe(beforeMove);
    expect(moved.compilation.result).toEqual(
      compileTestResult({ ...source, children: [origin, repainted] }, { measureText }),
    );
    moved.rollback();
  });

  it('继承默认填色变化重新生成绘制结果，但复用节点完整布局', () => {
    const node: IRNode = { type: 'node', id: 'body', text: 'body' };
    const scope: IRScope = {
      type: 'scope',
      id: 'container',
      defaults: { node: { style: { fill: 'red' } } },
      children: [node],
    };
    const source: IRScene = { type: 'scene', version: 1, children: [scope] };
    const session = new WeaveManager(source);
    const mounted = session.mount();
    const container = readWeaveCurrent(session.root).children[0];
    if (container.type !== 'scope') throw new Error('Expected scope');
    const entry = readWeaveCurrent(container).children[0];
    if (entry.type !== 'node') throw new Error('Expected node');
    const previous = readWeaveCurrent(entry).compile?.value;
    expect(previous).toBeDefined();
    const next: IRScope = { ...scope, defaults: { node: { style: { fill: 'blue' } } } };
    const update = session.prepareUpdate({
      patched: [
        { kind: 'update', target: { kind: 'id', scopeId: session.root.scopeId, id: 'container' }, input: next },
      ],
    });
    expect(update.compilation.result).toEqual(compileTestResult({ ...source, children: [next] }));
    expect(update.compilation.result).not.toEqual(mounted.compilation.result);
    update.commit();
    update.finish();
    expect(readWeaveCurrent(entry).compile?.value.layout.overall).toBe(previous?.layout.overall);
  });
});
