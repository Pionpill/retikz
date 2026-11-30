// @vitest-environment jsdom
import { CompositeBaseSchema, defineComposite } from '@retikz/core';
import type { IRNode, IRPath, IRScene, IRScope } from '@retikz/core';
import { ReconcilerMode, SceneReconciler } from '@retikz/reconciler';
import type { CompileOptions, WeaveBatch } from '@retikz/reconciler';
import { expect, it } from 'vitest';
import { boolean, literal } from 'zod';

import { builtinRendererFactory, createRenderTarget } from '../../src/runtime';

const makeHost = (mode: ReconcilerMode, options: CompileOptions) => {
  const host = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const target = createRenderTarget({
    backend: 'svg',
    host,
    immutableOptions: { backend: 'svg', idPrefix: 'parity' },
    rendererFactory: builtinRendererFactory,
    configuration: () => ({}),
  });
  const session = new SceneReconciler(options, { mode, target: target.target });
  return { host, target, session };
};

/** 用独立完整模式编译最终 IR；不从增量会话的 Scene 或 patch 构造期望画面 */
const checkParity = (
  before: IRScene,
  after: IRScene,
  edit: (session: SceneReconciler) => WeaveBatch,
  options: CompileOptions = {},
) => {
  const incremental = makeHost(ReconcilerMode.Incremental, options);
  const full = makeHost(ReconcilerMode.Full, options);
  try {
    expect(incremental.session.mount(before).compilation.diagnostics).toEqual([]);
    const previous = incremental.host.cloneNode(true);
    expect(incremental.session.update(edit(incremental.session)).compilation.diagnostics).toEqual([]);
    expect(full.session.mount(after).compilation.diagnostics).toEqual([]);
    expect(previous.isEqualNode(full.host)).toBe(false);
    expect(incremental.target.read().snapshot.scene).toEqual(full.target.read().snapshot.scene);
    expect(incremental.host.isEqualNode(full.host)).toBe(true);
  } finally {
    incremental.session.dispose();
    full.session.dispose();
  }
};
const scene = (children: IRScene['children']): IRScene => ({
  type: 'scene',
  version: 1,
  viewBox: { x: -40, y: -40, width: 200, height: 100 },
  children,
});
const other: IRNode = { type: 'node', id: 'other', position: [80, 0] };

it('自动视窗下移动端点并修改路径描边，与独立布局和 SVG 输出一致', () => {
  const point = (x: number): IRNode => ({ type: 'node', id: 'a', position: [x, 0] });
  const line = (stroke: string): IRPath => ({
    type: 'path',
    id: 'edge',
    style: { stroke },
    children: [
      { type: 'step', kind: 'move', to: { id: 'a' } },
      { type: 'step', kind: 'line', to: { id: 'other' } },
    ],
  });
  const drawing = (x: number, stroke: string): IRScene => ({
    type: 'scene',
    version: 1,
    children: [point(x), other, line(stroke)],
  });
  checkParity(drawing(0, 'red'), drawing(-30, 'blue'), session => {
    const scopeId = session.getScopeId();
    return {
      patches: [
        { kind: 'update', target: { kind: 'id', scopeId, id: 'a' }, input: point(-30) },
        { kind: 'update', target: { kind: 'id', scopeId, id: 'edge' }, input: line('blue') },
      ],
    };
  });
});

it.each(['插入', '删除'] as const)('Scope 子树%s后兄弟和绘制顺序与独立首帧一致', action => {
  const child = { type: 'scope', id: 'group', children: [{ type: 'node', id: 'leaf' }] } satisfies IRScope;
  const without = scene([other]);
  const withGroup = scene([child, other]);
  if (action === '插入') {
    checkParity(without, withGroup, session => ({
      patches: [{ kind: 'insert', parentId: session.getScopeId(), index: 0, elements: [child] }],
    }));
  } else {
    checkParity(withGroup, without, session => ({
      patches: [{ kind: 'remove', target: { kind: 'scope', scopeId: session.getScopeId([0]) } }],
    }));
  }
});

it.each(['继承样式', '父组平移'] as const)('嵌套 Scope %s 与独立 SVG 首帧一致', kind => {
  const props = (edited: boolean) => ({
    type: 'scope' as const,
    id: 'outer',
    defaults: { node: { style: { fill: edited && kind === '继承样式' ? 'blue' : 'red' } } },
    transforms: [{ kind: 'translate' as const, x: edited && kind === '父组平移' ? 12 : 0, y: 0 }],
  });
  const drawing = (edited: boolean) =>
    scene([
      { ...props(edited), children: [{ type: 'scope', id: 'nested', children: [{ type: 'node', id: 'a' }, other] }] },
    ]);
  checkParity(drawing(false), drawing(true), session => ({
    patches: [{ kind: 'update', target: { kind: 'scope', scopeId: session.getScopeId([0]) }, input: props(true) }],
  }));
});

it.each(['换形状', '加标签', '删标签', '改文字', '改渐变'] as const)('节点%s后真实 SVG 与独立首帧一致', kind => {
  const input = (edited: boolean): IRNode => ({
    type: 'node',
    id: 'a',
    shape: edited && kind === '换形状' ? 'ellipse' : 'rectangle',
    text: kind === '改文字' ? (edited ? 'BB' : 'AA') : undefined,
    label:
      (kind === '加标签' && edited) || (kind === '删标签' && !edited) ? [{ text: 'L', position: 'top' }] : undefined,
    style: {
      fill:
        kind === '改渐变'
          ? {
              kind: 'linearGradient',
              angle: 45,
              stops: [
                { offset: 0, color: edited ? 'blue' : 'red' },
                { offset: 1, color: 'black' },
              ],
            }
          : 'red',
    },
  });
  checkParity(
    scene([input(false), other]),
    scene([input(true), other]),
    session => ({
      patches: [{ kind: 'update', target: { kind: 'id', scopeId: session.getScopeId(), id: 'a' }, input: input(true) }],
    }),
    {
      measureText: (text, font) => ({
        width: text.length * font.size,
        height: font.size,
        ascent: font.size,
        descent: 0,
      }),
    },
  );
});

it('Composite 局部替换并重排的增量输出等价于完整声明的首帧', () => {
  const cell = (key: string, color: string): IRNode => ({ type: 'node', id: key, key, style: { fill: color } });
  const component = defineComposite({
    namespace: 'parity',
    type: 'cells',
    schema: CompositeBaseSchema.extend({ namespace: literal('parity'), type: literal('cells'), edited: boolean() }),
    compile: ({ edited }, ctx) => {
      if (edited && ctx.canPatch)
        return {
          patches: [
            { kind: 'replace', target: 'c', content: cell('c', 'blue') },
            { kind: 'move', from: { target: 'c' }, to: { target: 'a', position: 'before' } },
          ],
        };
      return { children: Array.from(edited ? 'cab' : 'abc', key => cell(key, edited && key === 'c' ? 'blue' : 'red')) };
    },
  });
  const input = (edited: boolean) => ({ namespace: 'parity', type: 'cells', edited });
  checkParity(
    scene([input(false), other]),
    scene([input(true), other]),
    session => ({
      patches: [
        { kind: 'update', target: { kind: 'child', scopeId: session.getScopeId(), index: 0 }, input: input(true) },
      ],
    }),
    { composites: [component] },
  );
});
