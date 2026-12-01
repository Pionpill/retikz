import { CompositeBaseSchema, createCompositeInputBindings, defineComposite } from '@retikz/core';
import type { IRScene } from '@retikz/core';
import { it, expect } from 'vitest';
import { literal } from 'zod';

import { createLegend, legendDefinition } from '../../src/presentation';
import { compileTestResult } from '../helpers/compilation';

it('同一子图在两个图例槽位读取各自的运行时输入', () => {
  const leaf = defineComposite({
    namespace: 'fixture',
    type: 'leaf',
    schema: CompositeBaseSchema.extend({ namespace: literal('fixture'), type: literal('leaf') }),
    compile: (_source, ctx) => ({ children: [{ type: 'node', text: String(ctx.runtimeInput) }] }),
  });
  const child = { namespace: 'fixture', type: 'leaf' };
  const source: IRScene = {
    type: 'scene',
    version: 1,
    children: [createLegend({ content: { kind: 'items', items: [{ key: 'entry', sample: child, label: child }] } })],
  };
  const result = compileTestResult(source, {
    composites: [leaf, legendDefinition],
    compositeInputs: createCompositeInputBindings(source, [
      { path: ['children', 0, 'content', 'items', 0, 'sample'], input: 'prepared sample' },
      { path: ['children', 0, 'content', 'items', 0, 'label'], input: 'prepared label' },
    ]),
  });
  expect(JSON.stringify(result.scene)).toContain('prepared sample');
  expect(JSON.stringify(result.scene)).toContain('prepared label');
});
