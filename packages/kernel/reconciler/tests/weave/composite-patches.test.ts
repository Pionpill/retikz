import * as core from '@retikz/core';
import type { CompositeOutputPatch, IRChild, IRCoordinate, IRScene } from '@retikz/core';
import { CompositeBaseSchema, defineComposite, naturalLayoutProposal } from '@retikz/core';
import { expect, it, vi } from 'vitest';
import { boolean, literal, string } from 'zod';

import { CompileElementExecutor } from '../../src/compile';
import { WeaveManager } from '../../src/weave';
import { compileTestSnapshot } from '../helpers/compilation';

it('普通输出的 key 不进入图元编译，嵌套作者可读取自身 key', () => {
  const body = Object.freeze({ type: 'node' as const, key: 'body', text: '正文' });
  const nested = defineComposite({
    namespace: 'test',
    type: 'domain-key',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('domain-key'), key: string() }),
    compile: ({ key }) => ({
      children: [{ type: 'scope', id: 'shared', key: 'same-scope', children: [{ type: 'node', text: key }] }],
    }),
  });
  const parent = defineComposite({
    namespace: 'test',
    type: 'inline',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('inline') }),
    compile: () => ({
      children: [
        {
          type: 'scope',
          id: 'shared',
          key: 'same-scope',
          children: [body, { namespace: 'test', type: 'domain-key', key: 'body' }],
        },
      ],
    }),
  });
  const scene: IRScene = { type: 'scene', version: 1, children: [{ namespace: 'test', type: 'inline' }] };
  const options = { composites: [parent, nested] };
  const resolve = vi.spyOn(core, 'resolveNode');
  try {
    compileTestSnapshot(scene, options);
    new WeaveManager(scene, options).mount();
    const inputs = resolve.mock.calls.map(([ir]) => ir);
    expect(inputs.map(ir => ir.text)).toEqual(['正文', 'body', '正文', 'body']);
    for (const ir of inputs) expect(ir).not.toHaveProperty('key');
    expect(body.key).toBe('body');
  } finally {
    resolve.mockRestore();
  }
});

it('按同父 key 更新嵌套正文；回滚后仍基于上次成功输出', () => {
  const definition = defineComposite({
    namespace: 'test',
    type: 'patch',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('patch'), red: boolean() }),
    compile: ({ red }, ctx) => {
      const body = { type: 'node' as const, text: 'B', style: { fill: red ? 'red' : 'blue' } };
      if (ctx.canPatch) return { patches: [{ kind: 'replace', parent: 'B', target: 'body', content: body }] };
      return {
        children: [
          { type: 'node', key: 'A', text: 'A' },
          { type: 'scope', key: 'B', id: 'drawing-id', children: [{ ...body, key: 'body' }] },
        ],
      };
    },
  });
  const input = (red: boolean) => ({ namespace: 'test', type: 'patch', red });
  const scene = (red: boolean): IRScene => ({ type: 'scene', version: 1, children: [input(red)] });
  const options = { composites: [definition] };
  const expected = compileTestSnapshot(scene(true), options);
  const manager = new WeaveManager(scene(false), options);
  manager.mount();
  for (const rollback of [true, false]) {
    const update = manager.prepareUpdate({
      operations: [
        { kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: input(true) },
      ],
    });
    expect(update.compilation).toEqual(expected);
    if (rollback) update.rollback();
    else {
      update.commit();
      update.finish();
    }
  }
});

it('同父重排使用显式身份，后续补丁仍写入原来的 B', () => {
  const ids = ['A', 'B', 'C'];
  const input = (order: string, patch: boolean) => ({ namespace: 'test', type: 'order', order, patch });
  const definition = defineComposite({
    namespace: 'test',
    type: 'order',
    schema: CompositeBaseSchema.extend({
      namespace: literal('test'),
      type: literal('order'),
      order: string(),
      patch: boolean(),
    }),
    compile: ({ order, patch }, ctx) => {
      const node = (id: string) => ({ type: 'node' as const, text: patch && id === 'B' ? 'changed' : id });
      if (ctx.canPatch && patch) return { patches: [{ kind: 'replace', target: 'B', content: node('B') }] };
      return { children: Array.from(order, id => ({ ...node(id), key: id })) };
    },
  });
  const options = { composites: [definition] };
  const scene = (order: string, patch: boolean): IRScene => ({
    type: 'scene',
    version: 1,
    children: [input(order, patch)],
  });
  const manager = new WeaveManager(scene(ids.join(''), false), options);
  manager.mount();
  for (const patch of [false, true]) {
    const compiled = vi.spyOn(core, 'compileNode');
    const changed = manager.prepareUpdate({
      operations: [
        {
          kind: 'update',
          target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 },
          input: input('CAB', patch),
        },
      ],
    });
    try {
      expect(compiled).toHaveBeenCalledTimes(patch ? 1 : 0);
    } finally {
      compiled.mockRestore();
    }
    expect(changed.compilation).toEqual(compileTestSnapshot(scene('CAB', patch), options));
    changed.commit();
    changed.finish();
  }
});

it.each(['missing', 'cycle', 'missing-anchor', 'boundary', 'no-baseline', 'replacement-key'])(
  '无效输出 %s 不推进提交基线',
  reason => {
    const input = (invalid: boolean) => ({ namespace: 'test', type: 'invalid', invalid });
    const definition = defineComposite({
      namespace: 'test',
      type: 'invalid',
      schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('invalid'), invalid: boolean() }),
      compile: ({ invalid }, ctx) => {
        const child = { type: 'node' as const, text: 'body' };
        if (reason === 'no-baseline') return { patches: [] };
        if (!invalid)
          return {
            children: [
              ctx.createScope({ key: 'outer' }, [ctx.createScope({ key: 'inner' }, [child])]),
              { namespace: 'test', type: 'nested' },
            ],
          };
        if (reason === 'replacement-key')
          return { patches: [{ kind: 'replace', target: 'outer', content: { ...child, key: 'other' } }] };
        if (reason === 'cycle')
          return { patches: [{ kind: 'move', from: { parent: 'outer' }, to: { parent: 'inner' } }] };
        if (reason === 'missing-anchor')
          return { patches: [{ kind: 'insert', parent: 'inner', target: 'absent', position: 'after', content: [] }] };
        if (reason === 'boundary') return { patches: [{ kind: 'delete', parent: 'nested-only', target: '0' }] };
        return {
          patches: [
            { kind: 'delete', parent: 'outer' },
            { kind: 'delete', parent: 'inner' },
          ],
        };
      },
    });
    const nested = defineComposite({
      namespace: 'test',
      type: 'nested',
      schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('nested') }),
      compile: () => ({
        children: [{ type: 'scope', key: 'nested-only', children: [{ type: 'node', text: 'private' }] }],
      }),
    });
    const manager = new WeaveManager(
      { type: 'scene', version: 1, children: [input(false)] },
      { composites: [definition, nested] },
    );
    if (reason === 'no-baseline') {
      expect(() => manager.mount()).toThrow(/baseline/);
      return;
    }
    manager.mount();
    expect(() =>
      manager.prepareUpdate({
        operations: [
          { kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: input(true) },
        ],
      }),
    ).toThrow(/key|id|subtree/);
  },
);

it.each(['context', 'raw-keyed', 'raw-index'])('%s：首次深层替换只访问受影响的输出页且结果与全量一致', mode => {
  const count = 1024;
  const middle = count / 2;
  let originalChildReads = 0;
  const definition = defineComposite({
    namespace: 'test',
    type: 'pages',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('pages'), red: boolean() }),
    compile: ({ red }, ctx) => {
      const node = (i: number) => ({
        type: 'node' as const,
        text: String(i),
        style: { fill: i === middle && red ? 'red' : 'blue' },
      });
      const parent = 'cells-address';
      const target = String(middle);
      if (ctx.canPatch) return { patches: [{ kind: 'replace', parent, target, content: node(middle) }] };
      const nodes = Array.from({ length: count }, (_, i) => node(i));
      if (mode === 'context') {
        const group = ctx.createScope(
          {},
          nodes.map((child, i) => ({ ...child, key: String(i) })),
        );
        return { children: [ctx.keyed(parent, group)] };
      }
      return {
        children: [
          {
            type: 'scope',
            key: parent,
            children: new Proxy(
              mode === 'raw-keyed' ? nodes.map((child, i) => ({ ...child, key: String(i) })) : nodes,
              {
                get(items, field, receiver) {
                  if (typeof field === 'string' && /^\d+$/.test(field)) originalChildReads++;
                  return Reflect.get(items, field, receiver);
                },
              },
            ),
          },
        ],
      };
    },
  });
  const input = (red: boolean) => ({ namespace: 'test', type: 'pages', red });
  const options = { composites: [definition] };
  const scene = (red: boolean): IRScene => ({ type: 'scene', version: 1, children: [input(red)] });
  const expected = compileTestSnapshot(scene(true), options);
  const manager = new WeaveManager(scene(false), options);
  manager.mount();
  originalChildReads = 0;
  const visit = vi.spyOn(CompileElementExecutor.prototype, 'compilePreparedChild');
  try {
    const next = manager.prepareUpdate({
      operations: [
        { kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: input(true) },
      ],
    });
    expect(next.compilation).toEqual(expected);
    expect(visit.mock.calls.length).toBeLessThan(64);
    expect(originalChildReads).toBe(0);
    next.rollback();
  } finally {
    visit.mockRestore();
  }
});

it('空补丁沿用声明，但重新解析外部锚点；重放不保存上次的句柄', () => {
  let patchCalls = 0;
  const definition = defineComposite({
    namespace: 'test',
    type: 'reader',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('reader') }),
    compile: (_, ctx) => {
      if (ctx.canPatch) {
        patchCalls++;
        return { patches: [] };
      }
      const probe = ctx.layoutChild(
        { type: 'node', text: 'B', position: { of: 'anchor', direction: 'right' } },
        naturalLayoutProposal,
      );
      if (probe.kind === 'failed') return ctx.raise(probe.failure);
      return { children: [ctx.keyed('B', ctx.replay(probe.result))] };
    },
  });
  const anchor = (x: number): IRCoordinate => ({ type: 'coordinate', id: 'anchor', position: [x, 0] });
  const scene = (x: number): IRScene => ({
    type: 'scene',
    version: 1,
    children: [anchor(x), { namespace: 'test', type: 'reader' }],
  });
  const options = { composites: [definition] };
  const expected = compileTestSnapshot(scene(40), options);
  const manager = new WeaveManager(scene(0), options);
  manager.mount();
  const next = manager.prepareUpdate({
    operations: [
      { kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: anchor(40) },
    ],
  });
  expect(next.compilation).toEqual(expected);
  expect(patchCalls).toBeGreaterThan(0);
  next.rollback();
});

it('位置地址可替换未标记子项并改变类型；强制全算不暴露旧基线', () => {
  const input = (changed: boolean) => ({ namespace: 'test', type: 'index', changed });
  const seen: Array<boolean> = [];
  const definition = defineComposite({
    namespace: 'test',
    type: 'index',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('index'), changed: boolean() }),
    compile: ({ changed }, ctx) => {
      seen.push(ctx.canPatch);
      const child = changed
        ? { type: 'coordinate' as const, id: 'new', position: [0, 0] as [number, number] }
        : { type: 'node' as const, text: 'first' };
      if (ctx.canPatch) return { patches: [{ kind: 'replace', target: '1', content: child }] };
      return { children: [{ type: 'node', key: 'explicit', text: 'explicit' }, child] };
    },
  });
  const options = { composites: [definition] };
  const scene = (changed: boolean): IRScene => ({ type: 'scene', version: 1, children: [input(changed)] });
  const expected = compileTestSnapshot(scene(true), options);
  const manager = new WeaveManager(scene(false), options);
  manager.mount();
  for (const full of [false, true]) {
    const attempt = manager.prepareUpdate(
      {
        operations: [
          { kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: input(true) },
        ],
      },
      full,
    );
    expect(seen.at(-1)).toBe(!full);
    expect(attempt.compilation).toEqual(expected);
    attempt.rollback();
  }
});

it('重排后默认 key 与相同的显式 key 匹配，不混用其它父级的同名子项', () => {
  const definition = defineComposite({
    namespace: 'test',
    type: 'slots',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('slots'), swap: boolean() }),
    compile: ({ swap }, ctx) => {
      const body = (text: string) => ctx.createScope({}, [{ type: 'node', key: 'body', text }]);
      const first = swap ? ctx.keyed('0', body('first')) : body('first');
      const second = ctx.keyed('B', body('second'));
      return { children: [...(swap ? [second, first] : [first, second]), { type: 'node', text: 'index' }] };
    },
  });
  const input = (swap: boolean) => ({ namespace: 'test', type: 'slots', swap });
  const scene = (swap: boolean): IRScene => ({ type: 'scene', version: 1, children: [input(swap)] });
  const options = { composites: [definition] };
  const expected = compileTestSnapshot(scene(true), options);
  const manager = new WeaveManager(scene(false), options);
  manager.mount();
  const compiled = vi.spyOn(core, 'compileNode');
  try {
    const changed = manager.prepareUpdate({
      operations: [
        { kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: input(true) },
      ],
    });
    expect(changed.compilation).toEqual(expected);
    expect(compiled).not.toHaveBeenCalled();
    changed.rollback();
  } finally {
    compiled.mockRestore();
  }
});

it('结构补丁按候选树顺序寻址；跨父移动继承目标布局，失败或回滚不污染下一轮', () => {
  const node = (text: string, key?: string): IRChild => ({ type: 'node', text, key, id: key });
  const scope = (id: string, children: Array<IRChild>, key = id): IRChild => ({
    type: 'scope',
    id,
    key,
    children,
  });
  const input = (step: string) => ({ namespace: 'test', type: 'structural', step });
  const scene = (step: string): IRScene => ({ type: 'scene', version: 1, children: [input(step)] });
  const definition = defineComposite({
    namespace: 'test',
    type: 'structural',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('structural'), step: string() }),
    compile: ({ step }, ctx) => {
      const original = step === 'start';
      const destination = (children: Array<IRChild>) =>
        ctx.createScope({ id: 'right', key: 'right', transforms: [{ kind: 'translate', x: 17, y: 8 }] }, children);
      if (!ctx.canPatch)
        return {
          children: original
            ? [
                scope('left', [node('A', 'a'), node('B', 'b')]),
                ctx.createScope({}, [destination([])]),
                node('end', 'end'),
              ]
            : [
                node('end', 'end'),
                ctx.createScope({}, []),
                destination([node('X', 'x'), node('B', 'b'), node('Y', 'y')]),
                node('final'),
              ],
        };
      const patches: Array<CompositeOutputPatch> = [
        { kind: 'move', from: { parent: 'right' }, to: {} },
        { kind: 'insert', parent: 'right', content: [node('X', 'x'), node('Y', 'y')] },
        {
          kind: 'move',
          from: { parent: 'left', target: 'b' },
          to: { id: 'y', position: 'before' },
        },
        { kind: 'insert', parent: 'right', target: 'x', position: 'after', content: [scope('temporary', [])] },
        { kind: 'replace', parent: 'temporary', content: scope('renamed', [node('tmp')], 'temporary') },
        { kind: 'delete', id: 'renamed' },
        { kind: 'move', from: { target: 'end' }, to: { target: 'left', position: 'before' } },
        { kind: 'delete', parent: 'left' },
        { kind: 'insert', id: 'right', position: 'after', content: [node('last')] },
        { kind: 'replace', target: '3', content: node('draft') },
        { kind: 'move', from: { target: '3' }, to: { target: 'end', position: 'before' } },
        { kind: 'replace', target: '0', content: node('final') },
        { kind: 'move', from: { target: '0' }, to: {} },
      ];
      if (step === 'invalid') patches.push({ kind: 'delete', id: 'renamed' });
      return { patches };
    },
  });
  const options = { composites: [definition] };
  const manager = new WeaveManager(scene('start'), options);
  manager.mount();
  const update = (step: string) =>
    manager.prepareUpdate({
      operations: [
        { kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: input(step) },
      ],
    });
  expect(() => update('invalid')).toThrow(/renamed/);
  const expected = compileTestSnapshot(scene('done'), options);
  for (const commit of [false, true]) {
    const attempt = update('done');
    expect(attempt.compilation).toEqual(expected);
    if (commit) {
      attempt.commit();
      attempt.finish();
    } else attempt.rollback();
  }
});

it('重复 key 只告警；局部 key 和全局 id 均取最后一项，删除后恢复前一个 id', () => {
  const input = (updated: boolean) => ({ namespace: 'test', type: 'duplicates', updated });
  const scene = (updated: boolean): IRScene => ({ type: 'scene', version: 1, children: [input(updated)] });
  const node = (text: string) => ({ type: 'node' as const, key: 'k', id: 'same', text });
  const definition = defineComposite({
    namespace: 'test',
    type: 'duplicates',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('duplicates'), updated: boolean() }),
    compile: ({ updated }, ctx) => {
      if (!ctx.canPatch) return { children: updated ? [node('final'), node('new')] : [node('first'), node('second')] };
      return {
        patches: [
          { kind: 'replace', target: 'k', content: { ...node('edited'), id: 'edited' } },
          { kind: 'delete', id: 'edited' },
          { kind: 'insert', content: [node('inserted')] },
          { kind: 'delete', id: 'same' },
          { kind: 'replace', id: 'same', content: node('final') },
          { kind: 'insert', content: [node('new')] },
        ],
      };
    },
  });
  const options = { composites: [definition] };
  const manager = new WeaveManager(scene(false), options);
  expect(manager.mount().compilation.diagnostics.some(w => w.code === 'DUPLICATE_SIBLING_KEY')).toBe(true);
  const update = manager.prepareUpdate({
    operations: [
      { kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: input(true) },
    ],
  });
  expect(update.compilation).toEqual(compileTestSnapshot(scene(true), options));
  update.rollback();
});

it.each(['source', 'other-author', 'nested', 'insert-nested', 'replay', 'bound', 'not-scope'])(
  'id 寻址不能穿透所有权或把非 Scope 当容器：%s',
  mode => {
    const input = (edit: boolean) => ({ namespace: 'test', type: 'writer', edit });
    const other = { namespace: 'test', type: 'foreign' };
    const foreign = defineComposite({
      namespace: 'test',
      type: 'foreign',
      schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('foreign') }),
      compile: () => ({ children: [{ type: 'path', id: 'shared', children: [] }] }),
    });
    const writer = defineComposite({
      namespace: 'test',
      type: 'writer',
      schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('writer'), edit: boolean() }),
      compile: ({ edit }, ctx) => {
        if (edit && ctx.canPatch && mode === 'insert-nested')
          return {
            patches: [
              { kind: 'insert', content: [other] },
              { kind: 'delete', id: 'shared' },
            ],
          };
        if (edit && ctx.canPatch)
          return {
            patches:
              mode === 'not-scope'
                ? [{ kind: 'insert', parent: 'shared', content: [] }]
                : [{ kind: 'delete', id: 'shared' }],
          };
        if (mode === 'replay') {
          const probe = ctx.layoutChild(other, naturalLayoutProposal);
          if (probe.kind === 'failed') return ctx.raise(probe.failure);
          return { children: [{ type: 'node', id: 'shared' }, ctx.replay(probe.result)] };
        }
        if (mode === 'bound')
          return {
            children: [
              { type: 'node', id: 'shared' },
              ctx.bindChild({ type: 'scope', children: [{ type: 'node', id: 'shared' }] }, []),
            ],
          };
        return { children: [{ type: 'node', id: 'shared', text: 'writer' }, ...(mode === 'nested' ? [other] : [])] };
      },
    });
    const children: IRScene['children'] = [input(false)];
    if (mode === 'source')
      children.push({
        type: 'scope',
        localNamespace: true,
        children: [{ type: 'coordinate', id: 'shared', position: [0, 0] }],
      });
    if (mode === 'other-author') children.push(other);
    const manager = new WeaveManager({ type: 'scene', version: 1, children }, { composites: [writer, foreign] });
    manager.mount();
    for (let attempt = 0; attempt < 2; attempt++)
      expect(() =>
        manager.prepareUpdate({
          operations: [
            { kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: input(true) },
          ],
        }),
      ).toThrow(/another author|nested author|unknown output scope key/);
  },
);

it('源树只在同父 key 冲突时告警，修正后不沿用旧诊断', () => {
  const first: IRCoordinate = { type: 'coordinate', key: '1', id: 'point', position: [0, 0] };
  const scene: IRScene = {
    type: 'scene',
    version: 1,
    children: [first, { type: 'scope', children: [{ type: 'node', key: '1', text: 'other level' }] }],
  };
  const manager = new WeaveManager(scene);
  const mounted = manager.mount().compilation;
  expect(mounted.diagnostics).toEqual(compileTestSnapshot(scene).diagnostics);
  expect(mounted.diagnostics.filter(w => w.code === 'DUPLICATE_SIBLING_KEY')).toHaveLength(1);
  const next = manager.prepareUpdate({
    operations: [
      {
        kind: 'update',
        target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 },
        input: { ...first, key: 'point' },
      },
    ],
  });
  expect(next.compilation.diagnostics).toEqual([]);
  next.rollback();
});

it('多选删除按操作开始时的地址去重，各容器的下标互不漂移', () => {
  const input = (mode: string) => ({ namespace: 'test', type: 'batch-delete', mode });
  const scene = (mode: string): IRScene => ({ type: 'scene', version: 1, children: [input(mode)] });
  const def = defineComposite({
    namespace: 'test',
    type: 'batch-delete',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('batch-delete'), mode: string() }),
    compile: ({ mode }, ctx) => {
      const node = (id: string) => ({ type: 'node' as const, id, text: id });
      const group = (id: string, ids: Array<string>) => ({
        type: 'scope' as const,
        id,
        key: id,
        children: ids.map(node),
      });
      if (!ctx.canPatch)
        return {
          children:
            mode === 'done'
              ? [group('keep', ['C'])]
              : [
                  group('keep', ['A', 'B', 'C', 'D']),
                  node('root1'),
                  group('drop', ['nested']),
                  node('root3'),
                  node('root4'),
                ],
        };
      return {
        patches: [
          { kind: 'delete', parent: 'keep', target: ['0', '1', '0'] },
          { kind: 'delete', target: ['1', '3'] },
          { kind: 'delete', id: ['drop', 'nested', 'D', mode === 'invalid' ? 'missing' : 'root4'] },
        ],
      };
    },
  });
  const options = { composites: [def] };
  const manager = new WeaveManager(scene('start'), options);
  manager.mount();
  const update = (mode: string) =>
    manager.prepareUpdate({
      operations: [
        { kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: input(mode) },
      ],
    });
  expect(() => update('invalid')).toThrow(/missing/);
  const next = update('done');
  expect(next.compilation).toEqual(compileTestSnapshot(scene('done'), options));
  next.rollback();
});

it('Scope key 跨父重复时拒绝完整输出和补丁，不以绘图 id 或默认下标查找父级', () => {
  const input = (step: string) => ({ namespace: 'test', type: 'scope-keys', step });
  const def = defineComposite({
    namespace: 'test',
    type: 'scope-keys',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('scope-keys'), step: string() }),
    compile: ({ step }, ctx) => {
      const scope: IRChild = { type: 'scope', key: 'cell', children: [] };
      if (!ctx.canPatch)
        return {
          children: [
            { type: 'scope', id: 'drawing-only', children: [scope] },
            { type: 'scope', key: 'row', children: step === 'duplicate' ? [scope] : [] },
          ],
        };
      if (step === 'duplicate') return { patches: [{ kind: 'insert', parent: 'row', content: [scope] }] };
      return { patches: [{ kind: 'insert', parent: step, content: [] }] };
    },
  });
  const scene = (step: string): IRScene => ({ type: 'scene', version: 1, children: [input(step), input('start')] });
  const options = { composites: [def] };
  expect(() => compileTestSnapshot(scene('duplicate'), options)).toThrow(/duplicate output scope key: cell/);
  const manager = new WeaveManager(scene('start'), options);
  manager.mount();
  const update = (step: string) =>
    manager.prepareUpdate({
      operations: [
        { kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: input(step) },
      ],
    });
  expect(() => update('duplicate')).toThrow(/duplicate output scope key: cell/);
  for (const parent of ['drawing-only', '0']) expect(() => update(parent)).toThrow(/unknown output scope key/);
  const valid = update('cell');
  expect(valid.compilation).toEqual(compileTestSnapshot(scene('cell'), options));
  valid.rollback();
});

it('空补丁保留子输出但提交新的 artifact，显式布局变化或后续单点替换不误用旧结果', () => {
  const input = (step: string) => ({ namespace: 'test', type: 'published', step });
  const definition = defineComposite({
    namespace: 'test',
    type: 'published',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('published'), step: string() }),
    artifactSchema: string(),
    compile: ({ step }, ctx) => {
      const common = {
        artifact: step,
        ...(step === 'layout' ? { allocationBounds: { x: 0, y: 0, width: 300, height: 100 } } : {}),
      };
      const item = (i: number) => ({
        type: 'node' as const,
        key: String(i),
        position: [i, 0] as [number, number],
        style: { fill: step === 'paint' && i === 40 ? 'red' : 'blue' },
      });
      if (ctx.canPatch)
        return { ...common, patches: step === 'paint' ? [{ kind: 'replace', target: '40', content: item(40) }] : [] };
      return { ...common, children: Array.from({ length: 66 }, (_, i) => item(i)) };
    },
  });
  const scene = (s: string): IRScene => ({ type: 'scene', version: 1, children: [input(s)] });
  const options = { composites: [definition] };
  const manager = new WeaveManager(scene('start'), options);
  const first = manager.mount().compilation;
  const entry = manager.root.current!.children[0];
  if (entry.type !== 'composite') throw new Error('expected composite');
  const initialOutput = entry.current!.contribution!.output;
  for (const step of ['artifact', 'layout', 'fresh', 'paint']) {
    const next = manager.prepareUpdate({
      operations: [
        { kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: input(step) },
      ],
    });
    expect(next.compilation).toEqual(compileTestSnapshot(scene(step), options));
    next.commit();
    next.finish();
    if (step === 'artifact') expect(entry.current!.contribution!.output.primitives).toBe(initialOutput.primitives);
  }
  expect(first).toEqual(compileTestSnapshot(scene('start'), options));
});

it('更新外部锚点时空补丁不会遮蔽既有的连接依赖', () => {
  const input = (tag: string) => ({ namespace: 'test', type: 'linked-list', tag });
  const def = defineComposite({
    namespace: 'test',
    type: 'linked-list',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('linked-list'), tag: string() }),
    compile: (_declaration, ctx) =>
      ctx.canPatch
        ? { patches: [] }
        : {
            children: Array.from({ length: 65 }, (_, i) => ({
              type: 'node' as const,
              key: String(i),
              text: String(i),
              position: { of: 'anchor', direction: 'right' as const, distance: i },
            })),
          },
  });
  const anchor = (x: number): IRCoordinate => ({ type: 'coordinate', id: 'anchor', position: [x, 0] });
  const scene = (x: number, tag: string): IRScene => ({ type: 'scene', version: 1, children: [anchor(x), input(tag)] });
  const options = { composites: [def] };
  const m = new WeaveManager(scene(0, 'first'), options);
  m.mount();
  const update = m.prepareUpdate({
    operations: [
      { kind: 'update', target: { kind: 'child', scopeId: m.root.scopeId, index: 0 }, input: anchor(200) },
      { kind: 'update', target: { kind: 'child', scopeId: m.root.scopeId, index: 1 }, input: input('second') },
    ],
  });
  expect(update.compilation).toEqual(compileTestSnapshot(scene(200, 'second'), options));
  update.rollback();
});

it('跨页单点替换与全量输出一致，新出现的外部引用随后仍跟随坐标移动', () => {
  const input = (step: string) => ({ namespace: 'test', type: 'segments', step });
  const def = defineComposite({
    namespace: 'test',
    type: 'segments',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('segments'), step: string() }),
    compile: ({ step }, ctx) => {
      const node = (index: number): IRChild => ({
        type: 'node',
        key: String(index),
        position:
          index === 0 && (step === 'link' || step === 'move') ? { of: 'anchor', direction: 'right' } : [index, 0],
        style: {
          fill:
            index === 0 && step !== 'start'
              ? 'red'
              : index === 1025 && !['start', 'first'].includes(step)
                ? 'green'
                : 'blue',
        },
      });
      if (!ctx.canPatch) return { children: Array.from({ length: 2050 }, (_, i) => node(i)) };
      const i = step === 'second' ? 1025 : 0;
      return { patches: step === 'move' ? [] : [{ kind: 'replace', target: String(i), content: node(i) }] };
    },
  });
  const anchor = (x: number): IRCoordinate => ({ type: 'coordinate', id: 'anchor', position: [x, 0] });
  const scene = (step: string): IRScene => ({
    type: 'scene',
    version: 1,
    children: [anchor(step === 'move' ? 45 : 0), input(step)],
  });
  const opts = { composites: [def] };
  const m = new WeaveManager(scene('start'), opts);
  m.mount();
  for (const step of ['first', 'second', 'link', 'move']) {
    const edit = m.prepareUpdate({
      operations: [
        { kind: 'update', target: { kind: 'child', scopeId: m.root.scopeId, index: 1 }, input: input(step) },
        ...(step === 'move'
          ? [
              {
                kind: 'update' as const,
                target: { kind: 'child' as const, scopeId: m.root.scopeId, index: 0 },
                input: anchor(45),
              },
            ]
          : []),
      ],
    });
    expect(edit.compilation).toEqual(compileTestSnapshot(scene(step), opts));
    edit.commit();
    edit.finish();
  }
});

it.each([false, true])('页包围盒保持阴影极值；位于旋转及裁剪 Scope 内不提前合并：%s', nested => {
  const input = (small: boolean) => ({ namespace: 'test', type: 'bounds-list', small });
  const def = defineComposite({
    namespace: 'test',
    type: 'bounds-list',
    schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('bounds-list'), small: boolean() }),
    compile: ({ small }, ctx) => {
      const node = (i: number): IRChild => ({
        type: 'node',
        key: String(i),
        position: [i === 64 && small ? 5 : i * 5, i % 5],
        style: { shadow: { offsetX: 3, offsetY: -4, blur: 2 } },
      });
      return ctx.canPatch
        ? { patches: [{ kind: 'replace', target: '64', content: node(64) }] }
        : { children: Array.from({ length: 65 }, (_, i) => node(i)) };
    },
  });
  const scene = (small: boolean): IRScene => ({
    type: 'scene',
    version: 1,
    children: nested
      ? [
          {
            type: 'scope',
            transforms: [{ kind: 'rotate', degrees: 33 }],
            clip: { kind: 'rect', params: { x: 0, y: 0, width: 210, height: 80 } },
            children: [input(small)],
          },
        ]
      : [input(small)],
  });
  const options = { composites: [def] };
  const m = new WeaveManager(scene(false), options);
  const old = m.mount().compilation;
  expect(old).toEqual(compileTestSnapshot(scene(false), options));
  const update = m.prepareUpdate({
    operations: [
      {
        kind: 'update',
        target: { kind: 'child', scopeId: nested ? m.getScopeId([0]) : m.root.scopeId, index: 0 },
        input: input(true),
      },
    ],
  });
  expect(update.compilation).toEqual(compileTestSnapshot(scene(true), options));
  update.rollback();
  expect(old).toEqual(compileTestSnapshot(scene(false), options));
});
