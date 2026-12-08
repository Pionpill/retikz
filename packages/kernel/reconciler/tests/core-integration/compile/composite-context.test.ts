import {
  naturalLayoutProposal,
  ChildSchema,
  CompositeBaseSchema,
  createCompositeContextKey,
  defineComposite,
} from '@retikz/core';
import type { CompositeBoundChild, CompositeCompileContext, CompositeEvaluationResult, IRChild } from '@retikz/core';
import { expect, it } from 'vitest';
import { literal, string } from 'zod';

import { WeaveManager } from '../../../src/weave';
import { compileTestSnapshot, compileTestResult } from '../../helpers/compilation';

const record = createCompositeContextKey<string>('record');
const child = { namespace: 'fixture', type: 'reader' };
const reader = defineComposite({
  ...child,
  schema: CompositeBaseSchema.extend({ namespace: literal('fixture'), type: literal('reader') }),
  compile: (_ir, ctx) => ({
    children: [{ type: 'node', position: [0, 0], text: ctx.readContext(record) ?? 'absent' }],
  }),
});

it('Scope 内的后代能读取绑定而兄弟不能', () => {
  const parent = defineComposite({
    namespace: 'fixture',
    type: 'parent',
    schema: CompositeBaseSchema.extend({ namespace: literal('fixture'), type: literal('parent') }),
    compile: (_ir, ctx) => ({
      children: [ctx.provideContext({ type: 'scope', children: [child] }, record, 'provided'), child],
    }),
  });
  const output = compileTestResult(
    { type: 'scene', version: 1, children: [{ namespace: 'fixture', type: 'parent' }] },
    { composites: [reader, parent] },
  );
  expect(JSON.stringify(output.scene)).toContain('provided');
  expect(JSON.stringify(output.scene)).toContain('absent');
});

const schema = <T extends string>(type: T) =>
  CompositeBaseSchema.extend({ namespace: literal('fixture'), type: literal(type) });
const scene = (root: IRChild) => ({ type: 'scene' as const, version: 1 as const, children: [root] });
const probe = (ctx: CompositeCompileContext, input: CompositeBoundChild) => {
  const measured = ctx.layoutChild(input, naturalLayoutProposal);
  if (measured.kind === 'failed') return ctx.raise(measured.failure);
  return measured.result;
};

it('测量缓存按实际读取比较，区分正负零并复用 NaN', () => {
  const size = createCompositeContextKey<number>('size');
  const ignored = createCompositeContextKey<number>('size');
  let calls = 0;
  const meter = defineComposite({
    namespace: 'fixture',
    type: 'meter',
    schema: schema('meter'),
    compile: (_ir, ctx): CompositeEvaluationResult => {
      calls++;
      const value = ctx.readContext(size);
      return {
        kind: 'contribution',
        contribution: { axis: 'x', width: Object.is(value, -0) ? 2 : Number.isNaN(value) ? 3 : 1 },
      };
    },
  });
  const parent = defineComposite({
    namespace: 'fixture',
    type: 'measure',
    schema: schema('measure').extend({ child: ChildSchema }),
    compile: (_ir, ctx) => {
      const source = ctx.selectSourceChild(['child']);
      for (const [value, width] of [
        [0, 1],
        [0, 1],
        [-0, 2],
        [NaN, 3],
        [NaN, 3],
      ]) {
        const input = ctx.provideContext(ctx.provideContext(source, size, value), ignored, calls);
        expect(ctx.measureChild(input, naturalLayoutProposal, 'x')).toEqual({
          kind: 'resolved',
          result: { axis: 'x', width },
        });
      }
      return { children: [] };
    },
  });
  compileTestResult(scene({ namespace: 'fixture', type: 'measure', child: { namespace: 'fixture', type: 'meter' } }), {
    composites: [meter, parent],
  });
  expect(calls).toBe(3);
});

it.each(['siblings', 'base', 'replays', 'mixed', 'raw', 'single'])('同源候选共享放置权：%s', mode => {
  const parent = defineComposite({
    namespace: 'fixture',
    type: 'placement',
    schema: schema('placement').extend({ child: ChildSchema }),
    compile: (_ir, ctx) => {
      const source = mode === 'raw' ? child : ctx.selectSourceChild(['child']);
      const a = ctx.provideContext(source, record, 'candidate A');
      const b = ctx.withTheme({ mode: 'dark' }).provideContext(source, record, 'candidate B');
      const measured = probe(ctx, a);
      const replay = ctx.replay(measured);
      if (mode === 'base') return { children: [source, a] };
      if (mode === 'replays') return { children: [replay, ctx.replay(probe(ctx, b))] };
      if (mode === 'mixed') return { children: [replay, b] };
      if (mode === 'single')
        return { children: [ctx.keyed('body', ctx.createScope({ theme: { mode: 'dark' } }, [replay]))] };
      return { children: [a, b] };
    },
  });
  const run = () =>
    compileTestResult(scene({ namespace: 'fixture', type: 'placement', child }), { composites: [reader, parent] });
  if (mode === 'single' || mode === 'raw') {
    const output = JSON.stringify(run().scene);
    expect(output).toContain('candidate A');
    expect(output.includes('candidate B')).toBe(mode === 'raw');
  } else expect(run).toThrow(expect.objectContaining({ code: 'CORE_CONTRACT_VIOLATION' }));
});

it('动态生成的纯绘制子项与显式 undefined 遮蔽', () => {
  const selection = createCompositeContextKey<string | undefined>('selection');
  const visited: Array<string | undefined> = [];
  const generated = defineComposite({
    namespace: 'fixture',
    type: 'generated',
    schema: schema('generated'),
    compile: (_ir, ctx) => {
      visited.push(ctx.readContext(selection));
      return { children: [] };
    },
  });
  const wrap = defineComposite({
    namespace: 'fixture',
    type: 'wrap',
    schema: schema('wrap'),
    compile: (_ir, ctx) => {
      const ir = { namespace: 'fixture', type: 'generated' };
      return { children: [ir, ctx.provideContext(ir, selection, undefined)] };
    },
  });
  const host = defineComposite({
    namespace: 'fixture',
    type: 'host',
    schema: schema('host'),
    compile: (_ir, ctx) => ({
      children: [ctx.provideContext({ namespace: 'fixture', type: 'wrap', paintOnly: true }, selection, 'outer')],
    }),
  });
  compileTestResult(scene({ namespace: 'fixture', type: 'host' }), { composites: [host, wrap, generated] });
  expect(visited).toEqual(['outer', undefined]);
});

it('非法键与输出句柄无法伪装为输入', () => {
  const host = defineComposite({
    namespace: 'fixture',
    type: 'host',
    schema: schema('host'),
    compile: (_ir, ctx) => {
      expect(() => ctx.readContext({} as typeof record)).toThrow(
        expect.objectContaining({ code: 'CORE_CONTRACT_VIOLATION' }),
      );
      expect(() => ctx.provideContext(child, {} as typeof record, 'v')).toThrow(
        expect.objectContaining({ code: 'CORE_CONTRACT_VIOLATION' }),
      );
      const output = ctx.createScope({}, []);
      expect(() => ctx.provideContext(output as unknown as IRChild, record, 'v')).toThrow(
        expect.objectContaining({ code: 'CORE_CONTRACT_VIOLATION' }),
      );
      return { children: [] };
    },
  });
  compileTestResult(scene({ namespace: 'fixture', type: 'host' }), { composites: [host] });
});

it('增量更新及回滚对照独立完整编译', () => {
  const body = (id: string, ctx: CompositeCompileContext) => {
    const raw = { type: 'scope' as const, children: [child] };
    const target = id === 'none' ? raw : ctx.provideContext(raw, record, id);
    return ctx.keyed('body', ctx.createScope({}, [target]));
  };
  const parent = defineComposite({
    namespace: 'fixture',
    type: 'list',
    schema: schema('list').extend({ idValue: string(), tick: string() }),
    compile: (ir, ctx, previous?: { idValue: string }) => {
      const memo = { idValue: ir.idValue };
      if (ctx.canPatch)
        return {
          memo,
          patches:
            previous?.idValue === ir.idValue
              ? []
              : [{ kind: 'replace', target: 'body', content: body(ir.idValue, ctx) }],
        };
      return {
        memo,
        children: [
          ...Array.from({ length: 65 }, (_, i) => ({ type: 'node' as const, position: [i, 0] as [number, number] })),
          body(ir.idValue, ctx),
        ],
      };
    },
  });
  const input = (idValue: string, tick: string) => ({ namespace: 'fixture', type: 'list', idValue, tick });
  const options = { composites: [parent, reader] };
  const manager = new WeaveManager(scene(input('none', 'start')), options);
  let committed = manager.mount().compilation;
  for (const [index, id] of ['A', 'A', 'B', 'none', 'B'].entries()) {
    const next = input(id, String(index));
    const update = manager.prepareUpdate({
      patched: [{ kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: next }],
    });
    expect(update.compilation).toEqual(compileTestSnapshot(scene(next), options));
    if (index === 2) {
      update.rollback();
      expect(JSON.stringify(committed.result.scene)).toContain('"A"');
    } else {
      update.commit();
      update.finish();
      committed = update.compilation;
    }
  }
});

it('为裸 Scope 提供上下文不改变后代 patch 地址', () => {
  const parent = defineComposite({
    namespace: 'fixture',
    type: 'transparent',
    schema: schema('transparent').extend({ message: string() }),
    compile: (ir, ctx) => {
      const label: IRChild = { type: 'node', id: 'title', key: 'label', text: ir.message };
      if (ctx.canPatch) return { patches: [{ kind: 'replace', id: 'title', content: label }] };
      return {
        children: [ctx.provideContext({ type: 'scope', key: 'body', children: [label, child] }, record, 'inside')],
      };
    },
  });
  const input = (message: string) => ({ namespace: 'fixture', type: 'transparent', message });
  const options = { composites: [reader, parent] };
  const manager = new WeaveManager(scene(input('before')), options);
  manager.mount();
  const updated = manager.prepareUpdate({
    patched: [
      { kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: input('after') },
    ],
  });
  expect(updated.compilation).toEqual(compileTestSnapshot(scene(input('after')), options));
  expect(JSON.stringify(updated.compilation.result.scene)).toContain('inside');
  updated.rollback();
});

it('完整与增量入口对上下文 Scope 使用相同的后代身份检查', () => {
  const parent = defineComposite({
    namespace: 'fixture',
    type: 'duplicate',
    schema: schema('duplicate'),
    compile: (_ir, ctx) => {
      const group = { type: 'scope' as const, key: 'duplicate', children: [] };
      return { children: [ctx.provideContext({ type: 'scope', children: [group, group] }, record, 'A')] };
    },
  });
  const source = scene({ namespace: 'fixture', type: 'duplicate' });
  const options = { composites: [parent] };
  expect(() => compileTestSnapshot(source, options)).toThrow(/duplicate/i);
  expect(() => new WeaveManager(source, options).mount()).toThrow(/duplicate/i);
});

it('未放置的内层测量仍决定外层缓存，包括未命中和命中缓存的读取', () => {
  const width = createCompositeContextKey<number>('width');
  const innerIR = { namespace: 'fixture', type: 'inner' };
  const outerIR = { namespace: 'fixture', type: 'outer', child: innerIR };
  const inner = defineComposite({
    namespace: 'fixture',
    type: 'inner',
    schema: schema('inner'),
    compile: (_ir, ctx): CompositeEvaluationResult => ({
      kind: 'contribution',
      contribution: { axis: 'x', width: ctx.readContext(width) ?? 2 },
    }),
  });
  let outerCalls = 0;
  const outer = defineComposite({
    namespace: 'fixture',
    type: 'outer',
    schema: schema('outer').extend({ child: ChildSchema }),
    compile: (_ir, ctx): CompositeEvaluationResult => {
      outerCalls++;
      const input = ctx.selectSourceChild(['child']);
      // 第二次命中子测量缓存；正文没有放置被测子项。
      ctx.measureChild(input, naturalLayoutProposal, 'x');
      const measured = ctx.measureChild(input, naturalLayoutProposal, 'x');
      if (measured.kind === 'failed') return ctx.raise(measured.failure);
      return { kind: 'contribution', contribution: measured.result };
    },
  });
  const parent = defineComposite({
    namespace: 'fixture',
    type: 'measure',
    schema: schema('measure').extend({ child: ChildSchema }),
    compile: (_ir, ctx) => {
      const source = ctx.selectSourceChild(['child']);
      for (const value of [undefined, 7, 7, undefined]) {
        const candidate = value === undefined ? source : ctx.provideContext(source, width, value);
        const measured = ctx.measureChild(candidate, naturalLayoutProposal, 'x');
        expect(measured).toEqual({ kind: 'resolved', result: { axis: 'x', width: value ?? 2 } });
      }
      return { children: [] };
    },
  });
  compileTestResult(scene({ namespace: 'fixture', type: 'measure', child: outerIR }), {
    composites: [parent, outer, inner],
  });
  expect(outerCalls).toBe(3);
});

it('跨回调提供旧句柄按契约失败，不提交失败输出', () => {
  let previous: CompositeBoundChild | undefined;
  const host = defineComposite({
    namespace: 'fixture',
    type: 'owner',
    schema: schema('owner'),
    compile: (_ir, ctx) => {
      if (previous) ctx.provideContext(previous, record, 'wrong owner');
      previous = ctx.provideContext(child, record, 'original');
      return { children: [previous] };
    },
  });
  const source = scene({ namespace: 'fixture', type: 'owner' });
  compileTestResult(source, { composites: [host, reader] });
  expect(() => compileTestResult(source, { composites: [host, reader] })).toThrow(
    expect.objectContaining({ code: 'CORE_CONTRACT_VIOLATION' }),
  );
});

it('同值换源、移动子树及停止读取后跟随新的祖先而非旧绑定', () => {
  const root = defineComposite({
    namespace: 'fixture',
    type: 'switch',
    schema: schema('switch').extend({ step: string() }),
    compile: (ir, ctx) => {
      const left = ir.step === 'initial' ? ctx.provideContext(child, record, 'A') : child;
      const row = { type: 'scope' as const, children: [child] };
      const children =
        ir.step === 'moved'
          ? [ctx.provideContext(row, record, 'C'), left]
          : [left, ctx.provideContext(row, record, 'C')];
      const local = ctx.createScope(
        {},
        children.map(item => (ir.step === 'stopped' ? { type: 'node' as const, text: 'inactive' } : item)),
      );
      // 外层祖先由桥组件创建；桥内部没有额外调度节点。
      return { children: [local] };
    },
  });
  const host = defineComposite({
    namespace: 'fixture',
    type: 'bridge',
    schema: schema('bridge').extend({ step: string(), outer: string() }),
    compile: (ir, ctx) => ({
      children: [ctx.provideContext({ namespace: 'fixture', type: 'switch', step: ir.step }, record, ir.outer)],
    }),
  });
  const options = { composites: [root, host, reader] };
  const input = (step: string, outer: string) => ({ namespace: 'fixture', type: 'bridge', step, outer });
  const manager = new WeaveManager(scene(input('initial', 'A')), options);
  manager.mount();
  for (const [step, outer] of [
    ['inherit', 'A'],
    ['change', 'B'],
    ['moved', 'D'],
    ['stopped', 'E'],
    ['inherit', 'F'],
  ]) {
    const next = input(step, outer);
    const update = manager.prepareUpdate({
      patched: [{ kind: 'update', target: { kind: 'child', scopeId: manager.root.scopeId, index: 0 }, input: next }],
    });
    expect(update.compilation).toEqual(compileTestSnapshot(scene(next), options));
    const output = JSON.stringify(update.compilation.result.scene);
    if (step === 'stopped') expect(output).toContain('inactive');
    else expect(output).toContain(JSON.stringify(outer));
    update.commit();
    update.finish();
  }
});
