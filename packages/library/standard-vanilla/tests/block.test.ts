import { createFrame, frameDefinition } from '@retikz/standard/presentation';
import type { InputEmbedAdapter } from '@retikz/vanilla';
import { embed, compileToScene, scene, renderToSvg } from '@retikz/vanilla';
import { expect, it } from 'vitest';

import { block, blockHeader, blockSection, blockField } from '../src/block';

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
            size: { x: { kind: 'fixed', value: 320 } },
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
