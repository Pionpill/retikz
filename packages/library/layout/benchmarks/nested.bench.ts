import { CompositeBaseSchema, defineComposite } from '@retikz/core';
import type { IRChild, IRScene, ScenePrimitive } from '@retikz/core';
import { createFlexLayout, flexLayoutDefinition } from '@retikz/layout';
import { compileFlexLayout } from '@retikz/layout/compose';
import { SceneReconciler } from '@retikz/reconciler';
import { expect } from 'vitest';
import { literal, string } from 'zod';

import { defineBenchmark } from '../../../../scripts/benchmarks/scenario';
import { counters, observeContext } from './_context';

const leafDefinition = defineComposite({
  namespace: 'layout-bench',
  type: 'leaf',
  schema: CompositeBaseSchema.extend({ namespace: literal('layout-bench'), type: literal('leaf'), id: string() }),
  compile: (node, ctx) => ({
    allocationBounds: { x: 0, y: 0, width: 16, height: 8 },
    children: [ctx.createScope({ id: node.id }, [])],
  }),
});
function row(children: Array<IRChild>, width: number) {
  return createFlexLayout({
    direction: 'row',
    alignItems: 'start',
    size: { x: { kind: 'fixed', value: width }, y: { kind: 'fixed', value: 8 } },
    children: children.map(child => ({ kind: 'flex', child, basis: width / children.length, shrink: 0 })),
  });
}

function leafPositions(primitives: ReadonlyArray<ScenePrimitive>) {
  const positions: Array<{ id: string; x: number; y: number }> = [];
  function visit(nodes: ReadonlyArray<ScenePrimitive>, x: number, y: number) {
    for (const node of nodes) {
      if (node.type !== 'group') continue;
      let nextX = x,
        nextY = y;
      for (const transform of node.transforms ?? [])
        if (transform.kind === 'translate') {
          nextX += transform.x;
          nextY += transform.y;
        }
      if (node.id?.startsWith('leaf-')) positions.push({ id: node.id, x: nextX, y: nextY });
      visit(node.children, nextX, nextY);
    }
  }
  visit(primitives, 0, 0);
  return positions;
}

for (const depth of [0, 1, 2])
  defineBenchmark({ id: 'N1/depth=' + depth, dimensions: ['首次 mount', '每组额外 ' + depth + ' 层', '64'] }, () => {
    const expected = Array.from({ length: 64 }, (_, i) => ({ id: 'leaf-' + i, x: i * 16, y: 0 }));
    const groups = Array.from({ length: 8 }, (_, g) => {
      let group = row(
        expected.slice(g * 8, g * 8 + 8).map(({ id }) => ({ namespace: 'layout-bench', type: 'leaf', id })),
        128,
      );
      for (let i = 0; i < depth; i++) group = row([group], 128);
      return group;
    });
    const scene: IRScene = { type: 'scene', version: 1, children: [row(groups, 1024)] };
    const counts = counters();
    const diagnosticFlex: typeof flexLayoutDefinition = {
      ...flexLayoutDefinition,
      compile(node, ctx) {
        const isLeafGroup = node.children?.[0]?.child.type === 'leaf';
        return compileFlexLayout(node, isLeafGroup ? observeContext(ctx, counts) : ctx);
      },
    };
    const diagnostic = new SceneReconciler({ composites: [diagnosticFlex, leafDefinition], padding: 0 });
    try {
      expect(leafPositions(diagnostic.mount(scene).compilation.result.scene.primitives)).toEqual(expected);
    } finally {
      diagnostic.dispose();
    }
    expect(counts.layout).toBeGreaterThanOrEqual(64);
    expect(counts.replay).toBeGreaterThanOrEqual(64);
    const fresh = () => new SceneReconciler({ composites: [flexLayoutDefinition, leafDefinition], padding: 0 });
    let reconciler: ReturnType<typeof fresh>;
    return {
      observations: { containers: 9 + 8 * depth, ...counts },
      beforeEach: () => {
        reconciler = fresh();
      },
      run: () => reconciler.mount(scene),
      afterEach: () => reconciler.dispose(),
      verify: result => expect(leafPositions(result.compilation.result.scene.primitives)).toEqual(expected),
    };
  });
