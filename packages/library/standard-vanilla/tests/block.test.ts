import { createFrame, frameDefinition } from '@retikz/standard/presentation';
import type { InputEmbedAdapter } from '@retikz/vanilla';
import { embed, compileToScene, scene, renderToSvg } from '@retikz/vanilla';
import { expect, it } from 'vitest';

import {
  block,
  blockHeader,
  blockSection,
  blockField,
  functionBlock,
  logicBlock,
  moduleBlock,
  packageBlock,
} from '../src/block';

it('从源槽位向展开后的不同路径转交运行时输入', () => {
  const adapter: InputEmbedAdapter<string> = {
    kind: 'prepared',
    lower: input => ({
      node: createFrame({ children: [{ type: 'node', text: 'source' }] }),
      runtimeInputs: [{ path: [], input }],
      providerDependencies: { roots: [], providers: [] },
    }),
  };
  const slot = (props: string) => embed({ adapter, props });
  const definition: typeof frameDefinition = {
    ...frameDefinition,
    compile: (_source, context) => ({ children: [{ type: 'node', text: String(context.runtimeInput) }] }),
  };
  const source = scene({
    children: [
      block({
        children: [
          blockHeader({
            size: { x: { kind: 'fixed', value: 420 } },
            prefix: slot('prefix-ready'),
            suffix: slot('suffix-ready'),
            children: [slot('body-ready')],
          }),
          blockSection({ summary: slot('summary-ready'), children: [blockField({ value: { text: 'field-value' } })] }),
        ],
      }),
    ],
  });
  const svg = renderToSvg(compileToScene(source, { compile: { composites: [definition] } }).scene);
  for (const text of ['prefix-ready', 'suffix-ready', 'body-ready', 'summary-ready', 'field-value'])
    expect(svg).toContain(text);
});

it('functionBlock 支持混合 body 行与多 section 中嵌套绘图的运行时输入转交', () => {
  const adapter: InputEmbedAdapter<string> = {
    kind: 'prepared',
    lower: input => ({
      node: createFrame({ children: [{ type: 'node', text: 'source' }] }),
      runtimeInputs: [{ path: [], input }],
      providerDependencies: { roots: [], providers: [] },
    }),
  };
  const slot = (props: string) => embed({ adapter, props });
  const definition: typeof frameDefinition = {
    ...frameDefinition,
    compile: (_source, context) => ({ children: [{ type: 'node', text: String(context.runtimeInput) }] }),
  };
  const source = scene({
    children: [
      functionBlock({
        name: 'resolveNode',
        size: { x: { kind: 'fixed', value: 460 } },
        body: {
          sections: [
            {
              title: 'Stage 1',
              items: [
                'merge defaults',
                { id: 'step1', label: 'resolveNodeShape', value: 'bind shape' },
                slot('slot-section-1'),
              ],
            },
            {
              items: [{ value: 'value-only row' }, slot('slot-section-2')],
            },
          ],
        },
      }),
    ],
  });
  const svg = renderToSvg(compileToScene(source, { compile: { composites: [definition] } }).scene);
  for (const text of [
    'Stage 1',
    'merge defaults',
    'resolveNodeShape',
    'bind shape',
    'slot-section-1',
    'value-only row',
    'slot-section-2',
  ])
    expect(svg).toContain(text);

  const mixedArraySvg = renderToSvg(
    compileToScene(
      scene({
        children: [
          functionBlock({
            name: 'mixedFn',
            size: { x: { kind: 'fixed', value: 420 } },
            body: ['intro', { label: 'step', value: 'detail' }, slot('slot-array')],
          }),
        ],
      }),
      { compile: { composites: [definition] } },
    ).scene,
  );
  for (const text of ['intro', 'step', 'detail', 'slot-array']) expect(mixedArraySvg).toContain(text);

  // 无绘图时走零 normalizeChildren 路径
  const textOnlySectionsSvg = renderToSvg(
    compileToScene(
      scene({
        children: [
          functionBlock({
            name: 'textOnlySections',
            size: { x: { kind: 'fixed', value: 420 } },
            body: { sections: [{ title: 'OnlyText', items: [{ label: 'k', value: 'v' }] }] },
          }),
        ],
      }),
    ).scene,
  );
  expect(textOnlySectionsSvg).toContain('OnlyText');
  expect(textOnlySectionsSvg).toContain('>k</tspan>');
  expect(textOnlySectionsSvg).toContain('>v</tspan>');
});

it('logicBlock 支持混合 body 与多 section 嵌套绘图转交，且单区默认隐藏冗余标题', () => {
  const adapter: InputEmbedAdapter<string> = {
    kind: 'prepared',
    lower: input => ({
      node: createFrame({ children: [{ type: 'node', text: 'source' }] }),
      runtimeInputs: [{ path: [], input }],
      providerDependencies: { roots: [], providers: [] },
    }),
  };
  const slot = (props: string) => embed({ adapter, props });
  const definition: typeof frameDefinition = {
    ...frameDefinition,
    compile: (_source, context) => ({ children: [{ type: 'node', text: String(context.runtimeInput) }] }),
  };

  const singleSvg = renderToSvg(
    compileToScene(
      scene({
        children: [
          logicBlock({
            name: 'phase',
            size: { x: { kind: 'fixed', value: 360 } },
            body: [{ label: 'commit()', value: 'swap current' }, slot('logic-slot')],
          }),
        ],
      }),
      { compile: { composites: [definition] } },
    ).scene,
  );
  expect(singleSvg).toContain('>Logic</tspan>');
  expect(singleSvg).toContain('>commit()</tspan>');
  expect(singleSvg).toContain('swap current');
  expect(singleSvg).toContain('logic-slot');
  expect(singleSvg).not.toContain('>Body</tspan>');

  const groupedSvg = renderToSvg(
    compileToScene(
      scene({
        children: [
          logicBlock({
            name: 'lifecycle',
            size: { x: { kind: 'fixed', value: 360 } },
            body: {
              sections: [
                { title: 'Prepare', items: ['clone pending'] },
                { title: 'Commit', items: [slot('commit-slot')] },
              ],
            },
          }),
        ],
      }),
      { compile: { composites: [definition] } },
    ).scene,
  );
  for (const text of ['Prepare', 'clone pending', 'Commit', 'commit-slot']) expect(groupedSvg).toContain(text);
});

it('packageBlock 与 moduleBlock 支持跨卡字段连线并渲染紫色后缀', () => {
  const source = scene({
    children: [
      packageBlock({
        id: 'pkg-core',
        name: '@retikz/core',
        size: { x: { kind: 'fixed', value: 240 } },
        exports: [{ id: 'core-shape', name: 'Shape', value: 'shape registry' }],
      }),
      moduleBlock({
        id: 'mod-shape',
        name: 'shape',
        position: [300, 0],
        size: { x: { kind: 'fixed', value: 240 } },
        imports: [{ id: 'imp-core', name: '@retikz/core' }],
        exports: [{ id: 'exp-hex', name: 'hexagon', value: 'HexagonShape' }],
      }),
      {
        type: 'path',
        way: [
          { id: 'core-shape', anchor: 'out' },
          { id: 'imp-core', anchor: 'in' },
        ],
      },
    ],
  });
  const compiled = compileToScene(source).scene;
  const svg = renderToSvg(compiled);
  for (const text of ['@retikz/core', 'Package', 'shape', 'Module', 'Shape', 'HexagonShape', '#7c3aed']) {
    expect(svg).toContain(text);
  }
  expect(compiled.primitives.at(-1)).toMatchObject({ type: 'path', commands: [{ kind: 'move' }, { kind: 'line' }] });
});
