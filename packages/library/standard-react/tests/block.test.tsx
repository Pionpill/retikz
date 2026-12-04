import { Node, convertReactToInputScene } from '@retikz/react';
import * as vanilla from '@retikz/standard-vanilla/block';
import * as ir from '@retikz/standard/block';
import { normalizeScene, scene, compileToScene, renderToSvg } from '@retikz/vanilla';
import { expect, it } from 'vitest';

import { Block, BlockHeader, BlockContent, BlockField, BlockOutputSection } from '../src/block';

it('公开入口输出同一可序列化内容并自动收集编译依赖', () => {
  const field = { label: 'Status', value: { text: 'Accepted', style: { font: { weight: 600 } } } };
  const jsx = convertReactToInputScene(
    <Block id="card">
      <BlockContent>
        <BlockOutputSection id="result" summary="HTTP">
          <BlockField {...field} />
        </BlockOutputSection>
      </BlockContent>
    </Block>,
  );
  const input = scene({
    children: [
      vanilla.block({
        id: 'card',
        children: [
          vanilla.blockContent({
            children: [
              vanilla.blockOutputSection({ id: 'result', summary: 'HTTP', children: [vanilla.blockField(field)] }),
            ],
          }),
        ],
      }),
    ],
  });
  const direct = ir.block({
    id: 'card',
    children: [
      ir.blockContent({
        children: [ir.blockOutputSection({ id: 'result', summary: 'HTTP', children: [ir.blockField(field)] })],
      }),
    ],
  });
  expect(normalizeScene(jsx).ir).toEqual(normalizeScene(input).ir);
  expect(JSON.parse(JSON.stringify(normalizeScene(input).ir.children[0]))).toEqual(JSON.parse(JSON.stringify(direct)));
  const svg = renderToSvg(compileToScene(jsx).scene);
  expect(svg).toContain('Accepted');
  expect(svg).toMatch(/<text\b(?=[^>]*font-weight="600")(?=[^>]*font-size="14")[^>]*>/);
  expect(svg).toEqual(renderToSvg(compileToScene(input).scene));
});

it.each([undefined, '#bc3210'])('binds both header slots to the nearest block color: %s', color => {
  const slot = (text: string) => ({ type: 'node' as const, text });
  const jsx = convertReactToInputScene(
    <Block color={color}>
      <BlockHeader prefix={<Node text="before" />} suffix={<Node text="after" />} />
    </Block>,
  );
  const options = { prefix: slot('before'), suffix: slot('after') };
  const input = scene({ children: [vanilla.block({ color, children: [vanilla.blockHeader(options)] })] });
  const direct = ir.block({ color, children: [ir.blockHeader(options)] });
  expect(normalizeScene(jsx).ir).toEqual(normalizeScene(input).ir);
  expect(JSON.parse(JSON.stringify(normalizeScene(input).ir.children[0]))).toEqual(JSON.parse(JSON.stringify(direct)));
  const svg = renderToSvg(compileToScene(jsx).scene);
  expect(svg.match(new RegExp('fill="' + (color ?? '#2563eb') + '"', 'g'))).toHaveLength(4);
  expect(svg).not.toMatch(/<rect\b[^>]* stroke="currentColor"/);
  expect(svg.match(/font-size="14"/g)).toHaveLength(1);
  expect(svg.match(/font-size="12"/g)).toHaveLength(1);
  expect(svg.match(/fill-opacity="0\.12"/g)).toHaveLength(2);
});

it('作者 Scope 不截断父级颜色，嵌套 Block 则拥有自己的颜色', () => {
  const header = (text: string) => vanilla.blockHeader({ prefix: { type: 'node', text } });
  const rendered = compileToScene(
    scene({
      children: [
        vanilla.block({
          color: '#178164',
          children: [{ type: 'scope', children: [header('outer'), vanilla.block({ children: [header('inner')] })] }],
        }),
      ],
    }),
  );
  const svg = renderToSvg(rendered.scene);
  for (const color of ['#178164', '#2563eb'])
    expect(svg.match(new RegExp('fill="' + color + '"', 'g'))).toHaveLength(2);
});
