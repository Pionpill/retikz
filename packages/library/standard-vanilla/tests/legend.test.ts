import { createLegend, LegendContentKind, legendDefinition, legendProvider } from '@retikz/standard/presentation';
import { embed, compileToScene, normalizeScene, renderToSvg, scene } from '@retikz/vanilla';
import { describe, expect, it } from 'vitest';

import type { InputLegend } from '../src/presentation';
import { legend } from '../src/presentation';

const input = {
  id: 'authored-legend',
  meta: { source: 'vanilla' },
  title: { type: 'node', position: [0, 0], text: 'Status' },
  contentAlign: 'end',
  content: {
    kind: LegendContentKind.Items,
    items: [
      {
        key: 'active',
        sample: { type: 'node', position: [0, 0], text: 'A' },
        label: { type: 'node', position: [0, 0], text: 'Active' },
      },
    ],
  },
} satisfies InputLegend;

describe('图例（）', () => {
  it('按每个 Legend 源槽位转交借用的实例输入，不写入 IR', () => {
    const sample = { key: 'sample input' };
    const label = { key: 'label input' };
    const child = (runtimeInput: object) =>
      embed({
        props: runtimeInput,
        adapter: {
          kind: 'probe',
          lower: () => ({
            node: createLegend({ content: { kind: 'items', items: [] } }),
            providerDependencies: { roots: [], providers: [] },
            runtimeInputs: [{ path: [], input: runtimeInput }],
          }),
        },
      });
    const normalized = normalizeScene(
      scene({
        children: [
          legend({ content: { kind: 'items', items: [{ key: 'pair', sample: child(sample), label: child(label) }] } }),
        ],
      }),
    );
    expect(normalized.runtimeInputs).toEqual([
      { path: ['children', 0, 'content', 'items', 0, 'sample'], input: sample },
      { path: ['children', 0, 'content', 'items', 0, 'label'], input: label },
    ]);
    expect(normalized.runtimeInputs?.[0].input).toBe(sample);
    expect(JSON.stringify(normalized.ir)).not.toContain('sample input');
  });

  it('创建一个稳定的嵌入，其适配器下沉到规范的 Legend IR', () => {
    const legendEmbed = legend(input);
    const normalized = normalizeScene(scene({ children: [legendEmbed] }));

    expect(legendEmbed).toMatchObject({ type: 'embed', adapter: { kind: 'standard.legend' }, id: 'authored-legend' });
    expect(normalized.ir.children[0]).toEqual(createLegend(input));
    expect(normalized.ir.children[0]).toMatchObject({ contentAlign: 'end' });
    expect(normalized.contributions[0]).toEqual({ roots: [legendProvider.key], providers: [legendProvider] });
  });

  it('在相同的编译环境中渲染与直接规范 IR 相同的 SVG', () => {
    const legendEmbed = legend(input);
    const normalized = normalizeScene(scene({ children: [legendEmbed] }));
    const direct = normalized.ir.children[0];
    const directOutput = renderToSvg(
      compileToScene({ type: 'scene', version: 1, children: [direct] }, { compile: { composites: [legendDefinition] } })
        .scene,
    );
    const vanillaOutput = renderToSvg(
      compileToScene(scene({ children: [legendEmbed] }), { compile: { composites: [legendDefinition] } }).scene,
    );

    expect(legendProvider.makeDefinition([])).toBe(legendDefinition);
    expect(vanillaOutput).toBe(directOutput);
  });
});
