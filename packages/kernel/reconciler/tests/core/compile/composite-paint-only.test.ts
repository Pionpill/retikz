import {
  calculateBoundsOfPrimitives,
  createCompositeInputBindings,
  defineComposite,
  naturalLayoutProposal,
} from '@retikz/core';
import type { CompositeCompileScopeProps, IRChild, IRPathBase } from '@retikz/core';
import type { CompileProvenanceSnapshot } from '@retikz/reconciler';
import { SceneReconciler } from '@retikz/reconciler';
import { describe, expect, it, vi } from 'vitest';
import { literal, strictObject } from 'zod';

import { NamespaceStack } from '../../../src/execute/runtime/state/namespace';
import { compileTestResult } from '../../helpers/compilation';

const line: IRPathBase = {
  type: 'path',
  id: 'handle',
  children: [
    { type: 'step', kind: 'move', to: [100, 20] },
    { type: 'step', kind: 'line', to: [150, 20] },
  ],
};

const draw = (props: CompositeCompileScopeProps, children: Array<IRChild> = [line]) => {
  const definition = defineComposite({
    namespace: 'test',
    type: 'marks',
    schema: strictObject({ namespace: literal('test'), type: literal('marks') }),
    compile: (_, ctx) => ({ children: [ctx.createScope(props, children)] }),
  });
  return compileTestResult(
    { type: 'scene', version: 1, children: [{ namespace: 'test', type: 'marks' }] },
    { composites: [definition] },
  ).scene;
};

describe('Composite 输出参与策略', () => {
  it('纯绘制的相对游标和局部插值与普通路径相同', () => {
    const path: IRPathBase = {
      type: 'path',
      children: [
        { type: 'step', kind: 'move', to: [30, 20] },
        { type: 'step', kind: 'line', to: { relative: [2, 1] } },
        { type: 'step', kind: 'line', to: { relativeAccumulate: [4, 3] } },
        {
          type: 'step',
          kind: 'line',
          to: {
            between: [
              [0, 0],
              [20, 40],
            ],
            fraction: 0.5,
          },
        },
      ],
    };
    const normal = draw({}, [path]).primitives[0];
    const pure = draw({ paintOnly: true }, [path]).primitives[0];
    expect(normal.type).toBe('group');
    if (normal.type !== 'group') throw Error('missing drawing group');
    expect(pure).toEqual({ ...normal, paintOnly: true });
  });
  it('只更新一个同 key 手柄时，两个手柄均保留其直接父组并与独立 Full 一致', () => {
    const definition = defineComposite({
      namespace: 'test',
      type: 'owners',
      schema: strictObject({ namespace: literal('test'), type: literal('owners') }),
      compile: (_, ctx) => ({
        children: [
          ctx.createScope(
            { paintOnly: true, id: 'outer' },
            ['left', 'right'].map(id => ({
              type: 'scope' as const,
              key: id,
              id,
              children: [
                { ...line, key: 'handle', style: { stroke: id === 'left' && ctx.runtimeInput ? 'red' : 'blue' } },
              ],
            })),
          ),
        ],
      }),
    });
    const input = { namespace: 'test', type: 'owners' };
    const source = { version: 1 as const, type: 'scene' as const, children: [input] };
    const session = new SceneReconciler({ composites: [definition] }, { mode: 'incremental', captureProvenance: true });
    const baseline = new SceneReconciler(
      {
        composites: [definition],
        compositeInputs: createCompositeInputBindings(source, [{ path: ['children', 0], input: true }]),
      },
      { mode: 'full', captureProvenance: true },
    );
    const readParents = ({ ownerMap }: CompileProvenanceSnapshot) =>
      [...ownerMap.values()]
        .filter(owner => owner.id === 'handle')
        .map(owner => ({
          scope: owner.parent && ownerMap.get(owner.parent)?.id,
          path: owner.emissions[0]?.primitivePath,
        }));
    try {
      const before = session.mount(source).compilation;
      const after = session.update({
        patched: [
          {
            kind: 'update',
            target: { kind: 'child', index: 0, scopeId: session.getScopeId() },
            input,
            bindings: [{ path: [], input: true }],
          },
        ],
      }).compilation;
      const full = baseline.mount(source).compilation;
      const parents = readParents(before.provenance!);
      expect(parents.map(p => p.scope)).toEqual(['left', 'right']);
      expect(parents[0].path).not.toEqual(parents[1].path);
      expect(readParents(after.provenance!)).toEqual(parents);
      expect(readParents(full.provenance!)).toEqual(parents);
      expect(after.result.scene).toEqual(full.result.scene);
      const oldGroup = before.result.scene.primitives[0];
      const newGroup = after.result.scene.primitives[0];
      if (oldGroup.type !== 'group' || newGroup.type !== 'group') throw Error('missing drawing group');
      expect(newGroup.children[0]).not.toEqual(oldGroup.children[0]);
      expect(newGroup.children[1]).toEqual(oldGroup.children[1]);
    } finally {
      baseline.dispose();
      session.dispose();
    }
  });
  it('父组件的 probe 和带裁剪 replay 只测量正常子项', () => {
    const measure = (enabled: boolean) => {
      const measured = vi.fn();
      const child = defineComposite({
        namespace: 'test',
        type: 'child',
        schema: strictObject({ namespace: literal('test'), type: literal('child') }),
        compile: (_, ctx) => ({
          children: [
            line,
            ...(enabled
              ? [ctx.createScope({ paintOnly: true, transforms: [{ kind: 'translate', x: 600, y: 200 }] }, [line])]
              : []),
          ],
        }),
      });
      const parent = defineComposite({
        namespace: 'test',
        type: 'parent',
        schema: strictObject({ namespace: literal('test'), type: literal('parent') }),
        compile: (_, ctx) => {
          const probe = ctx.layoutChild({ namespace: 'test', type: 'child' }, naturalLayoutProposal);
          if (probe.kind === 'failed') return ctx.raise(probe.failure);
          measured(probe.result.visualBounds, probe.result.allocationBounds);
          return {
            children: [
              ctx.replay(probe.result, { clip: { kind: 'rect', params: { x: 0, y: 0, width: 1000, height: 500 } } }),
            ],
          };
        },
      });
      const result = compileTestResult(
        { version: 1, type: 'scene', children: [{ namespace: 'test', type: 'parent' }] },
        { composites: [child, parent] },
      );
      expect(measured).toHaveBeenCalledOnce();
      return { layout: result.scene.layout, measured: measured.mock.calls };
    };
    expect(measure(true)).toEqual(measure(false));
  });
  it('嵌套绘制组保留裁剪、局部变换和绘制身份，不读写名字', () => {
    const register = vi.spyOn(NamespaceStack.prototype, 'register');
    const lookup = vi.spyOn(NamespaceStack.prototype, 'lookupReference');
    try {
      const scene = draw({ paintOnly: true, id: 'outer' }, [
        {
          type: 'scope',
          id: 'inner',
          position: [10, 5],
          clip: { kind: 'rect', params: { x: 0, y: 0, width: 200, height: 80 } },
          children: [{ type: 'coordinate', id: 'unused', position: [1, 2] }, line],
        },
      ]);
      expect(scene.resources.clips).toHaveLength(1);
      expect(calculateBoundsOfPrimitives(scene.primitives, scene.resources)).toBeDefined();
      expect(calculateBoundsOfPrimitives(scene.primitives, scene.resources, 'measurement')).toBeUndefined();
      expect(scene.primitives[0]).toMatchObject({
        id: 'outer',
        paintOnly: true,
        children: [{ id: 'inner', transforms: [{ kind: 'translate', x: 10, y: 5 }], children: [{ id: 'handle' }] }],
      });
      if (scene.primitives[0]?.type === 'group' && scene.primitives[0].children[0]?.type === 'group') {
        expect(scene.primitives[0].children[0].paintOnly).toBeUndefined();
      }
      expect(register).not.toHaveBeenCalled();
      expect(lookup).not.toHaveBeenCalled();
    } finally {
      register.mockRestore();
      lookup.mockRestore();
    }
  });

  it('仅关闭命中仍执行节点布局与名称注册', () => {
    const register = vi.spyOn(NamespaceStack.prototype, 'register');
    try {
      const model: Array<IRChild> = [{ type: 'node', id: 'named', position: [30, 10] }];
      const passive = draw({ pointerEvents: 'none' }, model);
      expect(register.mock.calls.some(([id]) => id === 'named')).toBe(true);
      expect(passive.layout).toEqual(draw({}, model).layout);
    } finally {
      register.mockRestore();
    }
  });

  it('手柄组的绘图 id 不会成为外部可寻址的布局目标', () => {
    for (const paintOnly of [undefined, true] as const) {
      const child = defineComposite({
        namespace: 'test',
        type: 'child',
        schema: strictObject({ namespace: literal('test'), type: literal('child') }),
        compile: (_, ctx) => ({ children: [ctx.createScope({ id: 'anchor', paintOnly }, [line])] }),
      });
      const reader = defineComposite({
        namespace: 'test',
        type: 'reader',
        schema: strictObject({ namespace: literal('test'), type: literal('reader') }),
        compile: (_, ctx) => {
          const probe = ctx.layoutChild({ namespace: 'test', type: 'child' }, naturalLayoutProposal);
          if (probe.kind === 'failed') return ctx.raise(probe.failure);
          const read = () => ctx.resolvePathTargets(probe.result, { source: { id: 'anchor' }, points: [] });
          if (paintOnly) expect(read).toThrow(/source/);
          else expect(read().source).toHaveLength(2);
          return { children: [] };
        },
      });
      compileTestResult(
        { version: 1, type: 'scene', children: [{ namespace: 'test', type: 'reader' }] },
        { composites: [child, reader] },
      );
    }
  });

  it('多页声明只更换绑定时与完整会话一致，非法切换不会提交', () => {
    const def = defineComposite({
      namespace: 'test',
      type: 'toggle',
      schema: strictObject({ namespace: literal('test'), type: literal('toggle') }),
      compile: (_, ctx) => {
        const items = Array.from({ length: 34 }, (_item, index) => ({ ...line, id: 'mark' + index }));
        return {
          children: [
            ctx.createScope(
              { key: 'marks', paintOnly: ctx.runtimeInput ? true : undefined },
              ctx.runtimeInput === 'bad' ? [{ type: 'path', kind: 'missing' }] : items,
            ),
          ],
        };
      },
    });
    const input = { namespace: 'test', type: 'toggle' };
    const source = { version: 1, type: 'scene', children: [input] } as const;
    const scene = { ...source, children: [input] };
    const options = { composites: [def] };
    const session = new SceneReconciler(options, { mode: 'incremental' });
    try {
      session.mount(scene);
      const target = { kind: 'child' as const, index: 0, scopeId: session.getScopeId() };
      const toggle = (value: boolean | string) =>
        session.update({ patched: [{ kind: 'update', target, input, bindings: [{ path: [], input: value }] }] });
      for (const value of [true, false, true]) {
        const output = toggle(value);
        const full = new SceneReconciler(
          {
            ...options,
            compositeInputs: createCompositeInputBindings(scene, [{ path: ['children', 0], input: value }]),
          },
          { mode: 'full' },
        );
        try {
          expect(output.compilation.result.scene).toEqual(full.mount(scene).compilation.result.scene);
        } finally {
          full.dispose();
        }
        expect(() => toggle('bad')).toThrow();
        expect(session.read()).toBe(output);
      }
    } finally {
      session.dispose();
    }
  });
  it.each([true, undefined] as const)('测量策略独立于命中：paintOnly=%s', paintOnly => {
    const normal = draw({ paintOnly });
    const passive = draw({ paintOnly, pointerEvents: 'none' });
    expect(passive.primitives[0]).toMatchObject({ type: 'group', pointerEvents: 'none' });
    expect(normal.primitives[0]?.pointerEvents).toBeUndefined();
    expect(passive.layout).toEqual(normal.layout);
    if (paintOnly) {
      expect(normal.layout).toEqual(draw({}, []).layout);
      expect(normal.primitives[0]).toMatchObject({ type: 'group', paintOnly: true, children: [{ id: 'handle' }] });
    } else expect(normal.layout).not.toEqual(draw({}, []).layout);
  });
  it('纯绘制元素读取正常节点，节点移动后重新绘制但不发布自身尺寸', () => {
    const anchor = (x: number): IRChild => ({ type: 'node', id: 'anchor', position: [x, 12] });
    const path: IRPathBase = {
      ...line,
      paintOnly: true,
      pointerEvents: 'none',
      label: { text: 'guide' },
      children: [
        { type: 'step', kind: 'move', to: { id: 'anchor', anchor: 'center' } },
        { type: 'step', kind: 'line', to: [900, 100] },
      ],
    };
    const source = (x: number) => ({ type: 'scene' as const, version: 1 as const, children: [anchor(x), path] });
    const inc = new SceneReconciler({}, { mode: 'incremental' });
    const full = new SceneReconciler({}, { mode: 'full' });
    try {
      const first = inc.mount(source(10)).compilation.result.scene;
      const next = inc.update({
        patched: [
          { kind: 'update', target: { kind: 'child', index: 0, scopeId: inc.getScopeId() }, input: anchor(40) },
        ],
      }).compilation.result.scene;
      expect(next).toEqual(full.mount(source(40)).compilation.result.scene);
      expect(first.primitives.at(-1)).not.toEqual(next.primitives.at(-1));
      expect(next.layout).toEqual(compileTestResult({ ...source(40), children: [anchor(40)] }).scene.layout);
      expect(next.primitives.at(-1)).toMatchObject({ paintOnly: true, pointerEvents: 'none' });
    } finally {
      inc.dispose();
      full.dispose();
    }
  });

  it('切换作者 Scope 的参与策略，使后代名称失效或恢复，增量与 Full 一致', () => {
    const scope = (paintOnly?: true) => ({
      type: 'scope' as const,
      id: 'group',
      paintOnly,
      children: [{ type: 'node' as const, id: 'inner', aliasIds: ['alias'], position: [20, 10] as [number, number] }],
    });
    const path: IRPathBase = {
      ...line,
      children: [
        { type: 'step', kind: 'move', to: { id: 'alias', anchor: 'center' } },
        { type: 'step', kind: 'line', to: [80, 20] },
      ],
    };
    const scene = (pure?: true) => ({ version: 1 as const, type: 'scene' as const, children: [scope(pure), path] });
    const inc = new SceneReconciler({}, { mode: 'incremental' });
    try {
      inc.mount(scene());
      for (const value of [true, undefined, true] as const) {
        const after = inc.update({
          patched: [
            { kind: 'update', target: { kind: 'child', scopeId: inc.getScopeId(), index: 0 }, input: scope(value) },
          ],
        }).compilation.result;
        const full = new SceneReconciler({}, { mode: 'full' });
        try {
          expect(after).toEqual(full.mount(scene(value)).compilation.result);
        } finally {
          full.dispose();
        }
      }
    } finally {
      inc.dispose();
    }
  });

  it('纯绘制 Scope 内的坐标在增量首帧挂载与切换时与 Full 一致', () => {
    const scope = (paintOnly?: true) => ({
      type: 'scope' as const,
      paintOnly,
      children: [{ type: 'coordinate' as const, id: 'point', position: [120, 80] as [number, number] }],
    });
    const path: IRPathBase = {
      ...line,
      children: [
        { type: 'step', kind: 'move', to: { id: 'point' } },
        { type: 'step', kind: 'line', to: [0, 0] },
      ],
    };
    const scene = (pure?: true) => ({
      type: 'scene' as const,
      version: 1 as const,
      children: [scope(pure), path],
    });
    const session = new SceneReconciler({}, { mode: 'incremental' });
    try {
      const mounted = session.mount(scene(true)).compilation.result;
      const initialFull = new SceneReconciler({}, { mode: 'full' });
      try {
        expect(mounted).toEqual(initialFull.mount(scene(true)).compilation.result);
      } finally {
        initialFull.dispose();
      }
      for (const value of [undefined, true] as const) {
        const after = session.update({
          patched: [
            {
              kind: 'update',
              target: { kind: 'child', scopeId: session.getScopeId(), index: 0 },
              input: scope(value),
            },
          ],
        }).compilation.result;
        const full = new SceneReconciler({}, { mode: 'full' });
        try {
          expect(after).toEqual(full.mount(scene(value)).compilation.result);
        } finally {
          full.dispose();
        }
        if (value) expect(after.scene.primitives).toEqual(mounted.scene.primitives);
        else expect(after.scene.primitives).not.toEqual(mounted.scene.primitives);
      }
    } finally {
      session.dispose();
    }
  });

  it.each(['node', 'coordinate', 'named scope', 'replay'])('围绕自身中心旋转保留 %s 的局部几何', kind => {
    const measure = (paintOnly?: true) => {
      const definition = defineComposite({
        namespace: 'test',
        type: 'rotate',
        schema: strictObject({ namespace: literal('test'), type: literal('rotate') }),
        compile: (_, ctx) => {
          const node = { type: 'node' as const, position: [90, 60] as [number, number], text: 'local' };
          const children = () => {
            if (kind === 'replay') {
              const probe = ctx.layoutChild(node, naturalLayoutProposal);
              if (probe.kind === 'failed') return ctx.raise(probe.failure);
              return [ctx.replay(probe.result)];
            }
            if (kind === 'coordinate')
              return [node, { type: 'coordinate' as const, id: 'far', position: [400, 300] as [number, number] }];
            if (kind === 'named scope') return [{ type: 'scope' as const, id: 'inner', children: [node] }];
            return [node];
          };
          return {
            children: [
              ctx.createScope(
                { paintOnly, transforms: [{ kind: 'rotate', degrees: 45, pivot: 'center' }] },
                children(),
              ),
            ],
          };
        },
      });
      return compileTestResult(
        { type: 'scene', version: 1, children: [{ namespace: 'test', type: 'rotate' }] },
        { composites: [definition] },
      ).scene;
    };
    expect(measure(true).primitives[0]).toEqual({ ...measure().primitives[0], paintOnly: true });
    expect(measure(true).layout).toEqual(draw({}, []).layout);
  });

  it('严格 schema 的多根 Composite 接受策略并传给绑定、重放与节点', () => {
    const child = defineComposite({
      namespace: 'test',
      type: 'multi',
      schema: strictObject({ namespace: literal('test'), type: literal('multi') }),
      artifactSchema: strictObject({ role: literal('drawing') }),
      compile: (_, ctx) => {
        const probe = ctx.layoutChild(line, naturalLayoutProposal);
        if (probe.kind === 'failed') return ctx.raise(probe.failure);
        return {
          artifact: { role: 'drawing' },
          children: [ctx.replay(probe.result), ctx.bindChild({ type: 'node', id: 'n', text: 'label' }, [])],
        };
      },
    });
    const result = compileTestResult(
      {
        type: 'scene',
        version: 1,
        children: [{ namespace: 'test', type: 'multi', paintOnly: true, pointerEvents: 'none' }],
      },
      { composites: [child] },
    );
    expect(result.artifacts).toEqual([]);
    expect(result.scene.primitives.length).toBeGreaterThan(1);
    expect(result.scene.primitives.every(p => p.paintOnly && p.pointerEvents === 'none')).toBe(true);
    expect(result.scene.layout).toEqual(draw({}, []).layout);
  });

  it('带变换与裁剪包装的重放在最外层输出根标记参与策略并保留来源', () => {
    const wrapped = defineComposite({
      namespace: 'test',
      type: 'wrapped',
      schema: strictObject({ namespace: literal('test'), type: literal('wrapped') }),
      compile: (_, ctx) => {
        const probe = ctx.layoutChild(
          { type: 'node', id: 'leaf', position: [10, 10], text: 'ok' },
          naturalLayoutProposal,
        );
        if (probe.kind === 'failed') return ctx.raise(probe.failure);
        return {
          children: [
            ctx.replay(probe.result, {
              transforms: [{ kind: 'translate', x: 20, y: 30 }],
              clip: { kind: 'rect', params: { x: 0, y: 0, width: 100, height: 100 } },
            }),
          ],
        };
      },
    });
    const session = new SceneReconciler({ composites: [wrapped] }, { mode: 'full', captureProvenance: true });
    try {
      const { result, provenance } = session.mount({
        type: 'scene',
        version: 1,
        children: [{ namespace: 'test', type: 'wrapped', paintOnly: true, pointerEvents: 'none' }],
      }).compilation;
      const top = result.scene.primitives[0];
      expect(top).toMatchObject({ type: 'group', paintOnly: true, pointerEvents: 'none' });
      if (top?.type === 'group' && top.children[0]?.type === 'group') {
        expect(top.children[0].paintOnly).toBeUndefined();
        expect(top.children[0].pointerEvents).toBeUndefined();
      }
      expect(
        calculateBoundsOfPrimitives(result.scene.primitives, result.scene.resources, 'measurement'),
      ).toBeUndefined();
      expect([...provenance!.ownerMap.values()].some(owner => owner.id === 'leaf')).toBe(true);
    } finally {
      session.dispose();
    }
  });

  it('Composite 切换纯绘制时，下游路径的生成引用在增量与 Full 下同步失效或恢复', () => {
    const box = defineComposite({
      namespace: 'test',
      type: 'box',
      schema: strictObject({ namespace: literal('test'), type: literal('box') }),
      compile: () => ({ children: [{ type: 'node', id: 'gen', position: [50, 50], text: 'hi' }] }),
    });
    const path: IRPathBase = {
      ...line,
      children: [
        { type: 'step', kind: 'move', to: { id: 'gen' } },
        { type: 'step', kind: 'line', to: [100, 100] },
      ],
    };
    const make = (paintOnly?: true) => ({
      type: 'scene' as const,
      version: 1 as const,
      children: [{ namespace: 'test', type: 'box', ...(paintOnly ? { paintOnly } : {}) }, path],
    });
    const inc = new SceneReconciler({ composites: [box] }, { mode: 'incremental' });
    try {
      inc.mount(make());
      for (const value of [true, undefined] as const) {
        const after = inc.update({
          patched: [
            {
              kind: 'update',
              target: { kind: 'child', scopeId: inc.getScopeId(), index: 0 },
              input: make(value).children[0],
            },
          ],
        }).compilation.result;
        const full = new SceneReconciler({ composites: [box] }, { mode: 'full' });
        try {
          expect(after).toEqual(full.mount(make(value)).compilation.result);
        } finally {
          full.dispose();
        }
      }
    } finally {
      inc.dispose();
    }
  });
});
