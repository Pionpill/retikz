import { CompositeBaseSchema, createCompositeInputBindings, defineComposite } from '@retikz/core';
import type { IRScene } from '@retikz/core';
import { pathClipDefinition } from '@retikz/extension';
import { expect, it } from 'vitest';
import { literal } from 'zod';

import {
  arrayDefinition,
  mapDefinition,
  matrixDefinition,
  stackDefinition,
  queueDefinition,
  chainDefinition,
} from '../../src/collection';
import { createSurface, surfaceDefinition, createLegend, legendDefinition } from '../../src/presentation';
import { compileTestResult } from '../helpers/compilation';
import { compileMeasured } from '../helpers/compile-measured';

const leaf = defineComposite({
  namespace: 'fixture',
  type: 'leaf',
  schema: CompositeBaseSchema.extend({ namespace: literal('fixture'), type: literal('leaf') }),
  compile: (_source, context) => ({ children: [{ type: 'node', text: String(context.runtimeInput) }] }),
});
const cell = { content: { namespace: 'fixture', type: 'leaf' } };
const common = { namespace: 'standard', defaultCell: { style: { textColor: 'red' } } };
it('六类显式集合格按作者路径传递数据，在测量与回放中继承文字样式', () => {
  const rowSlots = [
    ['items', 0],
    ['items', 1],
  ];
  const cases = [
    ...['array', 'stack', 'queue'].map(type => ({ node: { ...common, type, items: [cell, cell] }, slots: rowSlots })),
    {
      node: { ...common, type: 'map', entries: [{ key: cell, value: cell }] },
      slots: [
        ['entries', 0, 'key'],
        ['entries', 0, 'value'],
      ],
    },
    {
      node: { ...common, type: 'matrix', items: [[cell, cell]] },
      slots: [
        ['items', 0, 0],
        ['items', 0, 1],
      ],
    },
    {
      node: {
        ...common,
        type: 'chain',
        items: [
          'start',
          {
            kind: 'parallel',
            branches: [{ items: [{ kind: 'cell', ...cell }] }, { items: [{ kind: 'cell', ...cell }] }],
          },
          'end',
        ],
      },
      slots: [0, 1].map(branch => ['items', 1, 'branches', branch, 'items', 0]),
    },
  ];
  const source: IRScene = { version: 1, type: 'scene', children: cases.map(entry => entry.node) };
  const bindings = cases.flatMap(({ slots }, index) =>
    slots.map((slot, column) => ({
      path: ['children', index, ...slot, 'content'],
      input: `prepared-${index}-${column}`,
    })),
  );
  const result = compileTestResult(source, {
    composites: [
      leaf,
      arrayDefinition,
      stackDefinition,
      queueDefinition,
      mapDefinition,
      matrixDefinition,
      chainDefinition,
    ],
    clips: [pathClipDefinition],
    compositeInputs: createCompositeInputBindings(source, bindings),
  });
  const output = JSON.stringify(result.scene);
  for (const binding of bindings) expect(output).toContain(binding.input);
  expect(output).toContain('red');
});

const defaults = { node: { layout: { minimumSize: { width: 180, height: 95 } } } };
const node = { type: 'node', text: 'X' } as const;
it.each([
  createSurface({ namespace: 'standard', type: 'surface', child: node, defaults, overflow: 'clip' }),
  createLegend({ defaults, content: { kind: 'items', items: [{ key: 'k', sample: node }] } }),
  createLegend({ defaults, content: { kind: 'ramp', sample: node, ticks: [] } }),
])('局部默认尺寸在 $type 分配与回放前生效', source => {
  const result = compileMeasured(source, {
    composites: [surfaceDefinition, legendDefinition],
    clips: [pathClipDefinition],
  });
  const { defaults: localDefaults, ...unstyled } = source;
  const inherited = compileTestResult(
    { version: 1, type: 'scene', children: [{ type: 'scope', defaults: localDefaults, children: [unstyled] }] },
    {
      composites: [surfaceDefinition, legendDefinition],
      clips: [pathClipDefinition],
    },
  );
  expect(result.scene.resources.clips.map(clip => clip.path)).toEqual(
    inherited.scene.resources.clips.map(clip => clip.path),
  );
  expect(result.artifacts.map(artifact => artifact.value)).toEqual(inherited.artifacts.map(artifact => artifact.value));
  expect(result.allocationBounds.width).toBeGreaterThanOrEqual(180);
  expect(result.allocationBounds.height).toBeGreaterThanOrEqual(95);
});
