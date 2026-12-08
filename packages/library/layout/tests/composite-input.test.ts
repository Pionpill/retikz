import {
  CompositeBaseSchema,
  createCompositeInputBindings,
  defineComposite,
  defineTheme,
  RetikzCoreError,
  RetikzCoreErrorCode,
} from '@retikz/core';
import type { IRScene } from '@retikz/core';
import { SceneReconciler } from '@retikz/reconciler';
import { describe, expect, it } from 'vitest';
import { literal } from 'zod';

import {
  createFlexLayout,
  createGridLayout,
  createOverlayLayout,
  flexLayoutDefinition,
  gridLayoutDefinition,
  overlayLayoutDefinition,
  LayoutItemKind,
  LayoutOverflow,
  layoutGuides,
  replayLayoutChildren,
} from '../src';
import { compileTestResult } from './helpers/compilation';

const leaf = defineComposite({
  namespace: 'fixture',
  type: 'prepared',
  schema: CompositeBaseSchema.extend({ namespace: literal('fixture'), type: literal('prepared') }),
  compile: (_node, context) => ({ children: [{ type: 'node', position: [0, 0], text: String(context.runtimeInput) }] }),
});

describe('Layout 准备子输入', () => {
  it('同一 Grid 源只切换运行时绑定，失败不改变已提交帧', () => {
    const grid = createGridLayout({
      columns: [{ kind: 'fixed', value: 20 }],
      rows: [{ kind: 'fixed', value: 10 }],
      children: [{ kind: 'grid', child: createOverlayLayout({}) }],
    });
    const source: IRScene = { type: 'scene', version: 1, children: [grid] };
    const options = { composites: [gridLayoutDefinition, overlayLayoutDefinition] };
    const inc = new SceneReconciler(options, { mode: 'incremental' });
    const update = (input: unknown) =>
      inc.update({
        patched: [
          {
            kind: 'update',
            target: { kind: 'child', scopeId: inc.getScopeId(), index: 0 },
            input: grid,
            bindings: [{ path: [], input }],
          },
        ],
      }).compilation.result;
    try {
      const baseline = inc.mount(source).compilation.result;
      const full = new SceneReconciler(
        {
          ...options,
          compositeInputs: createCompositeInputBindings(source, [
            { path: ['children', 0], input: { guides: layoutGuides } },
          ]),
        },
        { mode: 'full' },
      );
      try {
        expect(update({ guides: layoutGuides })).toEqual(full.mount(source).compilation.result);
      } finally {
        full.dispose();
      }
      const subtree = update({ guides: { draw: layoutGuides, scope: 'subtree' } });
      expect(JSON.stringify(subtree.scene.primitives).match(/"paintOnly":true/g)).toHaveLength(2);
      const marker = (tag: string) => () => [
        { type: 'node' as const, position: [0, 0] as const, layout: { textWrap: 'nowrap' as const }, text: tag },
      ];
      const subtreeA = JSON.stringify(
        update({ guides: { draw: marker('guide-a'), scope: 'subtree' } }).scene.primitives,
      );
      expect(subtreeA.match(/guide-a/g)).toHaveLength(2);
      const subtreeB = JSON.stringify(
        update({ guides: { draw: marker('guide-b'), scope: 'subtree' } }).scene.primitives,
      );
      expect(subtreeB.match(/guide-b/g)).toHaveLength(2);
      expect(subtreeB).not.toContain('guide-a');
      const local = update({ guides: layoutGuides });
      expect(JSON.stringify(local.scene.primitives).match(/"paintOnly":true/g)).toHaveLength(1);
      const committed = inc.read();
      expect(() => update({ guides: { draw: layoutGuides, scope: 'invalid' } })).toThrow();
      expect(() => update({ guides: { scope: 'subtree' } })).toThrow();
      expect(() =>
        update({
          guides: () => {
            throw Error('projection failed');
          },
        }),
      ).toThrow('projection failed');
      expect(() => update({ guides: true })).toThrowError(
        expect.objectContaining({
          name: RetikzCoreError.name,
          code: RetikzCoreErrorCode.ContractViolation,
        }),
      );
      expect(() => update({ guides: () => [null] })).toThrow();
      expect(() => update({ guides: () => ({}) })).toThrow();
      expect(inc.read()).toBe(committed);
      expect(update({})).toEqual(baseline);
    } finally {
      inc.dispose();
    }
  });

  it('固定列中的 fill 子布局不被未占用的 content 列改为 intrinsic 提案', () => {
    const child = createFlexLayout({ size: { x: { kind: 'fill' } }, children: [] });
    const fixed = { kind: 'fixed', value: 40 } as const;
    const render = (extra: boolean) =>
      compileTestResult(
        {
          type: 'scene',
          version: 1,
          children: [
            createGridLayout({
              columns: extra ? [fixed, { kind: 'content', mode: 'natural' }] : [fixed],
              rows: [fixed],
              children: [{ kind: LayoutItemKind.Grid, child, column: { start: 0 }, row: { start: 0 } }],
            }),
          ],
        },
        { composites: [gridLayoutDefinition, flexLayoutDefinition] },
      ).scene;
    expect(render(true)).toEqual(render(false));
  });

  it('注册的 Grid 与 Overlay 接受独立的 id 和 key', () => {
    for (const identity of [{}, { id: 'container' }, { key: 'stable' }, { id: 'container', key: 'stable' }]) {
      for (const child of [
        createGridLayout({ ...identity, columns: [{ kind: 'fixed', value: 40 }] }),
        createOverlayLayout(identity),
      ]) {
        const result = compileTestResult(
          { type: 'scene', version: 1, children: [child] },
          { composites: [gridLayoutDefinition, overlayLayoutDefinition] },
        );
        expect(result.artifacts).toHaveLength(1);
      }
    }
  });

  it('保留每个 Layout 系列探测的实例输入', () => {
    const child = { namespace: 'fixture', type: 'prepared' };
    const containers = [
      createFlexLayout({ children: [{ kind: LayoutItemKind.Flex, child }] }),
      createGridLayout({
        columns: [{ kind: 'content', mode: 'natural' }],
        children: [{ kind: LayoutItemKind.Grid, child }],
      }),
      createOverlayLayout({ children: [{ kind: LayoutItemKind.Overlay, child }] }),
    ];

    for (const container of containers) {
      const source: IRScene = { type: 'scene', version: 1, children: [container] };
      const output = compileTestResult(source, {
        composites: [leaf, flexLayoutDefinition, gridLayoutDefinition, overlayLayoutDefinition],
        compositeInputs: createCompositeInputBindings(source, [
          { path: ['children', 0, 'children', 0, 'child'], input: 'prepared-layout-child' },
        ]),
      });

      expect(JSON.stringify(output.scene)).toContain('prepared-layout-child');
      expect(JSON.stringify(output.scene)).not.toContain('undefined');
    }
  });

  it('replayLayoutChildren 不校验消费方自带的 runtimeInput.guides 字段', () => {
    const host = defineComposite({
      namespace: 'fixture',
      type: 'custom-replay',
      schema: CompositeBaseSchema.extend({ namespace: literal('fixture'), type: literal('custom-replay') }),
      compile: (_node, context) => ({
        children: [replayLayoutChildren(context, [], { x: 0, y: 0, width: 20, height: 10 }, LayoutOverflow.Visible)],
      }),
    });
    const source: IRScene = {
      type: 'scene',
      version: 1,
      children: [{ namespace: 'fixture', type: 'custom-replay' }],
    };
    expect(() =>
      compileTestResult(source, {
        composites: [host],
        compositeInputs: createCompositeInputBindings(source, [
          { path: ['children', 0], input: { guides: ['axis', 'legend'] } },
        ]),
      }),
    ).not.toThrow();
  });
});

it('手写绑定按序号从实例主题取色，用正反斜纹分别画 padding 和 gap', () => {
  const grid = createGridLayout({
    padding: 4,
    columnGap: 3,
    columns: [
      { kind: 'fixed', value: 12 },
      { kind: 'fixed', value: 12 },
    ],
    rows: [{ kind: 'fixed', value: 8 }],
  });
  const source = {
    type: 'scene' as const,
    version: 1 as const,
    children: [{ type: 'scope' as const, theme: { name: 'guide-test' }, children: [grid] }],
  };
  const theme = defineTheme({ name: 'guide-test', resolve: () => ({ categorical: ['#123456', '#789abc'] }) });
  const compile = (colorIndex: number) =>
    compileTestResult(source, {
      composites: [gridLayoutDefinition],
      themeDefinitions: [theme],
      compositeInputs: createCompositeInputBindings(source, [
        { path: ['children', 0, 'children', 0], input: { guides: layoutGuides, colorIndex } },
      ]),
    });
  const scene = compile(1).scene;
  expect(scene.resources.paints).toHaveLength(2);
  expect(JSON.stringify(scene)).toContain('#789abc');
  expect(JSON.stringify(scene)).not.toContain('#123456');
  expect(JSON.stringify(compile(2).scene)).toContain('#123456');
});
