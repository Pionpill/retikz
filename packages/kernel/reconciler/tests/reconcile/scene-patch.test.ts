import { CompositeBaseSchema, defineComposite } from '@retikz/core';
import type { IRNode, IRPath, IRScene, ScenePrimitive } from '@retikz/core';
import { expect, it } from 'vitest';
import { boolean, literal } from 'zod';

import { ReconcilerMode, SceneReconciler } from '../../src';
import type { CompileOptions, SceneCommit, WeaveBatch } from '../../src';

const viewBox = { x: -50, y: -50, width: 200, height: 150 };
const untouched: IRNode = { type: 'node', id: 'untouched', position: [80, 0] };
const node = (props: Partial<IRNode> = {}): IRNode => ({ type: 'node', id: 'a', position: [0, 0], ...props });
const path = (x: number, stroke: string): IRPath => ({
  type: 'path',
  id: 'line',
  style: { stroke },
  children: [
    { type: 'step', kind: 'move', to: { id: 'a' } },
    { type: 'step', kind: 'line', to: [x, 30] },
  ],
});

/** 从真实提交目标读取一批消息，以首帧身份解释更新与删除，不以编译后的 Scene 差异替代消息 */
const observe = (source: IRScene, edit: (session: SceneReconciler) => WeaveBatch, options: CompileOptions = {}) => {
  const messages: Array<SceneCommit> = [];
  const session = new SceneReconciler(
    {
      measureText: (text, font) => ({
        width: text.length * font.size,
        height: font.size,
        ascent: font.size,
        descent: 0,
      }),
      ...options,
    },
    {
      mode: ReconcilerMode.Incremental,
      target: {
        prepare: message => {
          messages.push(message);
          return { commit() {}, rollback() {}, dispose() {} };
        },
      },
    },
  );
  try {
    expect(session.mount(source).compilation.diagnostics).toEqual([]);
    expect(session.update(edit(session)).compilation.diagnostics).toEqual([]);
    expect(messages).toHaveLength(2);
    const [initial, delta] = messages;
    if (initial.kind !== 'snapshot' || delta.kind !== 'patch') throw new Error('expected snapshot then patch');
    expect(delta.baseRevision).toBe(initial.revision);
    expect(delta.revision).toBe(initial.revision + 1);
    const old = new Map<string, ScenePrimitive>();
    let index = 0;
    const visit = (primitive: ScenePrimitive) => {
      old.set(JSON.stringify(initial.identities[index++].identity.path), primitive);
      if (primitive.type === 'group') primitive.children.forEach(visit);
    };
    initial.scene.primitives.forEach(visit);
    const patches = delta.patches
      .map(patch => {
        if (patch.kind === 'insert') {
          expect(patch.subtree.identities.every(binding => !old.has(JSON.stringify(binding.identity.path)))).toBe(true);
          return 'insert:' + patch.subtree.primitive.type;
        }
        if (patch.kind === 'remove' || patch.kind === 'update') {
          const original = old.get(JSON.stringify(patch.identity.path));
          expect(original).toBeDefined();
          if (patch.kind === 'update') {
            expect(patch.primitive.type).toBe(original?.type);
            if (original?.type !== 'group') expect(patch.primitive).not.toEqual(original);
          }
          return [patch.kind, original?.type, original?.id].filter(Boolean).join(':');
        }
        return patch.kind;
      })
      .sort();
    const root = delta.root ? Object.keys(delta.root).sort() : undefined;
    if (root) expect(root.length).toBeGreaterThan(0);
    return { patches, root };
  } finally {
    session.dispose();
  }
};

type LeafCase = {
  name: string;
  before: IRNode | IRPath;
  after: IRNode | IRPath;
  expected: Array<string>;
  expectedRoot?: Array<string>;
  autoLayout?: boolean;
  linked?: boolean;
};
const cases: Array<LeafCase> = [
  { name: '节点改色', before: node(), after: node({ style: { fill: 'red' } }), expected: ['update:rect:a'] },
  { name: '路径改描边', before: path(15, 'red'), after: path(15, 'blue'), expected: ['update:path:line'] },
  { name: '路径改端点', before: path(15, 'red'), after: path(25, 'red'), expected: ['update:path:line'] },
  {
    name: '固定视窗移动节点并更新依赖连线',
    before: node(),
    after: node({ position: [-20, 0] }),
    linked: true,
    expected: ['update:rect:a', 'update:path:line'],
  },
  {
    name: '自动边界随最左节点移动',
    before: node(),
    after: node({ position: [-20, 0] }),
    linked: true,
    autoLayout: true,
    expected: ['update:rect:a', 'update:path:line'],
    expectedRoot: ['layout'],
  },
  { name: '等宽文字替换', before: node({ text: 'AA' }), after: node({ text: 'BB' }), expected: ['update:text'] },
  {
    name: '新增标签',
    before: node(),
    after: node({ label: [{ text: 'L', position: 'top' }] }),
    expected: ['insert:text'],
  },
  {
    name: '移除标签',
    before: node({ label: [{ text: 'L', position: 'top' }] }),
    after: node(),
    expected: ['remove:text'],
  },
  {
    name: '矩形换为椭圆',
    before: node(),
    after: node({ shape: 'ellipse' }),
    expected: ['insert:ellipse', 'remove:rect:a'],
  },
];
it.each(cases)('$name：只提交必要的图元和根变化', ({ before, after, expected, expectedRoot, autoLayout, linked }) => {
  const children = before.type === 'path' ? [node(), before, untouched] : [before, untouched];
  if (linked) children.push(path(15, 'red'));
  const source: IRScene = { type: 'scene', version: 1, ...(autoLayout ? {} : { viewBox }), children };
  expect(
    observe(source, session => ({
      patched: [
        { kind: 'update', target: { kind: 'id', scopeId: session.getScopeId(), id: before.id! }, input: after },
      ],
    })),
  ).toEqual({
    patches: [...expected].sort(),
    root: expectedRoot ? [...expectedRoot].sort() : undefined,
  });
});

it('嵌套 Scope 默认色只更新继承该色的叶子', () => {
  const defaults = (fill: string) => ({ node: { style: { fill } } });
  const source: IRScene = {
    type: 'scene',
    version: 1,
    viewBox,
    children: [
      {
        type: 'scope',
        id: 'outer',
        defaults: defaults('red'),
        children: [
          { type: 'scope', id: 'inner', children: [node(), node({ id: 'override', style: { fill: 'black' } })] },
        ],
      },
      untouched,
    ],
  };
  expect(
    observe(source, session => ({
      patched: [
        {
          kind: 'update',
          target: { kind: 'scope', scopeId: session.getScopeId([0]) },
          input: { type: 'scope', id: 'outer', defaults: defaults('blue') },
        },
      ],
    })),
  ).toEqual({ patches: ['update:rect:a'], root: undefined });
});

it('共享渐变改色时更新资源集合与两个变化的引用，不触及纯色兄弟', () => {
  const paintNode = (id: string, color: string): IRNode =>
    node({
      id,
      style: {
        fill: {
          kind: 'linearGradient',
          angle: 45,
          stops: [
            { offset: 0, color },
            { offset: 1, color: 'black' },
          ],
        },
      },
    });
  const ids = ['a', 'b'];
  const source: IRScene = {
    type: 'scene',
    version: 1,
    viewBox,
    children: [...ids.map(id => paintNode(id, 'red')), untouched],
  };
  expect(
    observe(source, session => ({
      patched: ids.map(id => ({
        kind: 'update',
        target: { kind: 'id', scopeId: session.getScopeId(), id },
        input: paintNode(id, 'blue'),
      })),
    })),
  ).toEqual({ patches: ['update:rect:a', 'update:rect:b'], root: ['resources'] });
});

it('Composite 输入变化但带 key 的输出不变时只推进版本', () => {
  const component = defineComposite({
    namespace: 'matrix',
    type: 'stable',
    schema: CompositeBaseSchema.extend({ namespace: literal('matrix'), type: literal('stable'), flag: boolean() }),
    compile: () => ({ children: [node({ key: 'a' })] }),
  });
  const input = (flag: boolean) => ({ namespace: 'matrix', type: 'stable', flag });
  expect(
    observe(
      { type: 'scene', version: 1, viewBox, children: [input(false), untouched] },
      session => ({
        patched: [
          { kind: 'update', target: { kind: 'child', scopeId: session.getScopeId(), index: 0 }, input: input(true) },
        ],
      }),
      { composites: [component] },
    ),
  ).toEqual({ patches: [], root: undefined });
});
