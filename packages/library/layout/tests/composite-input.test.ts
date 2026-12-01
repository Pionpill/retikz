import { CompositeBaseSchema, createCompositeInputBindings, defineComposite } from '@retikz/core';
import type { IRScene } from '@retikz/core';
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
} from '../src';
import { compileTestResult } from './helpers/compilation';

const leaf = defineComposite({
  namespace: 'fixture',
  type: 'prepared',
  schema: CompositeBaseSchema.extend({ namespace: literal('fixture'), type: literal('prepared') }),
  compile: (_node, context) => ({ children: [{ type: 'node', position: [0, 0], text: String(context.runtimeInput) }] }),
});

describe('Layout 准备子输入', () => {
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
});
