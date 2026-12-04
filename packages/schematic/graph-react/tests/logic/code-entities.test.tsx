import { resolveCoreProviderDependencies } from '@retikz/core';
import * as graph from '@retikz/graph';
import * as vanilla from '@retikz/graph-vanilla';
import { convertReactToInputScene, Draw, Node } from '@retikz/react';
import { compileToScene, normalizeScene, renderToSvg } from '@retikz/vanilla';
import { describe, expect, expectTypeOf, it } from 'vitest';

import { ClassBlock, FunctionBlock, Graph, InstanceBlock, ObjectBlock, TypeBlock } from '../../src';

describe('Standard-backed code entities', () => {
  const examples = [
    [
      graph.createObjectBlock({ name: 'defaults', attributes: [{ name: 'enabled', value: false }] }),
      vanilla.objectBlock({ name: 'defaults', attributes: [{ name: 'enabled', value: false }] }),
      <ObjectBlock name="defaults" attributes={[{ name: 'enabled', value: false }]} />,
      '#2563eb',
      'false',
    ],
    [
      graph.createTypeBlock({ name: 'Status', definition: 'ok | error' }),
      vanilla.typeBlock({ name: 'Status', definition: 'ok | error' }),
      <TypeBlock name="Status" definition="ok | error" />,
      '#2563eb',
      'ok | error',
    ],
    [
      graph.createClassBlock({ name: 'Cache', templates: ['T'] }),
      vanilla.classBlock({ name: 'Cache', templates: ['T'] }),
      <ClassBlock name="Cache" templates={['T']} />,
      '#15803d',
      '>T</tspan>',
    ],
    [
      graph.createInstanceBlock({ name: 'cache', className: 'Cache', constructors: [{ params: ['size'] }] }),
      vanilla.instanceBlock({ name: 'cache', className: 'Cache', constructors: [{ params: ['size'] }] }),
      <InstanceBlock name="cache" className="Cache" constructors={[{ params: ['size'] }]} />,
      '#15803d',
      '(size)',
    ],
    [
      graph.createFunctionBlock({ name: 'parse', returns: 'Result', body: 'return result' }),
      vanilla.functionBlock({ name: 'parse', returns: 'Result', body: 'return result' }),
      <FunctionBlock name="parse" returns="Result" body="return result" />,
      '#c2410c',
      'return result',
    ],
  ] as const;
  it.each(examples)('direct / Vanilla / React compile the same entity', (source, input, element, color, content) => {
    const jsx = convertReactToInputScene(element);
    const authored = { type: 'scene' as const, children: [input] };
    expect(graph.CodeEntitySchema.parse(source)).toEqual(source);
    expect(normalizeScene(jsx).ir.children).toEqual([source]);
    expect(normalizeScene(authored).ir.children).toEqual([source]);
    const direct = compileToScene(
      { type: 'scene', version: 1, children: [source] },
      { compile: resolveCoreProviderDependencies({ contributions: [graph.codeEntityContribution] }) },
    ).scene;
    expect(compileToScene(jsx).scene).toEqual(direct);
    expect(compileToScene(authored).scene).toEqual(direct);
    const svg = renderToSvg(direct);
    expect(svg).toContain(content);
    expect(svg).toContain(color);
  });

  it.each(['attributes', 'methods'])('rejects definition with %s even when empty', key => {
    const input = { ...graph.createTypeBlock({ name: 'A', definition: 'B' }), [key]: [] };
    expect(graph.TypeBlockSchema.safeParse(input).success).toBe(false);
    expect(graph.CodeEntitySchema.safeParse(input).success).toBe(false);
  });

  it('keeps typed entry points exclusive, including previously assigned variables', () => {
    const mixed = { name: 'Mixed', definition: 'A', methods: ['get()'] };
    expectTypeOf(mixed).not.toMatchTypeOf<Parameters<typeof graph.createTypeBlock>[0]>();
    expectTypeOf(mixed).not.toMatchTypeOf<Parameters<typeof vanilla.typeBlock>[0]>();
    expectTypeOf(mixed).not.toMatchTypeOf<Parameters<typeof TypeBlock>[0]>();
  });

  it('allows name alone and composes structural sections without a definition', () => {
    expect(graph.TypeBlockSchema.safeParse(graph.createTypeBlock({ name: 'Empty' })).success).toBe(true);
    const props = {
      name: 'Index',
      templates: ['T'],
      note: 'extends Base',
      attributes: ['size'],
      methods: ['get()'],
    };
    const source = graph.createTypeBlock(props);
    expect(graph.TypeBlockSchema.parse(source)).toEqual(source);
    for (const hidden of [undefined, false, true, ['templates'] as Array<'templates'>]) {
      const svg = renderToSvg(
        compileToScene(
          convertReactToInputScene(
            <TypeBlock {...props} size={{ x: { kind: 'fixed', value: 300 } }} hiddenSectionTitles={hidden} />,
          ),
        ).scene,
      );
      expect(svg.includes('Templates')).toBe(hidden === false);
      expect(svg).toContain('>T</tspan>');
      expect(svg.includes('Methods')).toBe(hidden !== true);
      expect(svg).toContain('extends Base');
      expect(svg).toContain('size');
      expect(svg).not.toContain('Definition');
    }
    for (const extra of [{ extends: ['Old'] }, { intersections: [] }, { hiddenSectionTitles: ['body'] }]) {
      expect(graph.TypeBlockSchema.safeParse({ ...source, ...extra }).success).toBe(false);
    }
  });

  it('rejects fields and section keys from other entity kinds', () => {
    const src = graph.createFunctionBlock({ name: 'fn' });
    expect(graph.ClassBlockSchema.safeParse(src).success).toBe(false);
    for (const extra of [
      { attributes: [] },
      { sectionOrder: ['methods'] },
      { sectionOrder: ['params', 'params'] },
      { sectionIds: { methods: 'm' } },
    ]) {
      expect(graph.FunctionBlockSchema.safeParse({ ...src, ...extra }).success).toBe(false);
    }
  });

  it.each([
    [undefined, false],
    [false, true],
    [true, false],
    [['templates'] as Array<'templates'>, true],
    [['constructor'] as Array<'constructor'>, false],
  ] as const)('controls the constructor heading independently of its overloads', (hidden, visible) => {
    const props = { name: 'Box', constructor: [{ params: ['seed'] }, '()'], hiddenSectionTitles: hidden };
    const source = graph.createClassBlock(props);
    expect(graph.ClassBlockSchema.parse(source)).toEqual(source);
    const jsx = convertReactToInputScene(<ClassBlock {...props} />);
    expect(normalizeScene(jsx).ir.children).toEqual(
      normalizeScene({ type: 'scene', children: [vanilla.classBlock(props)] }).ir.children,
    );
    const svg = renderToSvg(compileToScene(jsx).scene);
    expect(svg.includes('>Constructor</tspan>')).toBe(visible);
    expect(svg).toContain('>constructor</tspan>');
    expect(svg).toContain('>(seed)</tspan>');
    expect(svg).toContain('>()</tspan>');
  });

  it('connects static fields and methods, sharing visibility with instance members', () => {
    const element = (
      <>
        <ClassBlock
          name="Store"
          size={{ x: { kind: 'fixed', value: 420 } }}
          sectionIds={{ staticMethods: 'staticOps' }}
          attributes={['size']}
          methods={[{ name: 'constructor', params: ['seed'] }]}
          staticAttributes={[{ id: 'limit', name: 'limit', type: 'number', visibility: 'private' }]}
          staticMethods={[{ id: 'create', name: 'create', returns: 'Store' }]}
        />
        <Draw
          way={[
            { id: 'limit', anchor: 'out' },
            { id: 'create', anchor: 'in' },
          ]}
        />
      </>
    );
    const { scene } = compileToScene(convertReactToInputScene(element));
    const svg = renderToSvg(scene);
    for (const text of [
      'Static Attributes',
      'Static Methods',
      '- limit',
      '+ create',
      '(): Store',
      '+ size',
      '+ constructor',
      '(seed)',
    ])
      expect(svg).toContain('>' + text + '</tspan>');
    expect(svg).not.toContain('>Constructor</tspan>');
    expect(scene.primitives.at(-1)).toMatchObject({ type: 'path', commands: [{ kind: 'move' }, { kind: 'line' }] });
    expect(
      graph.ClassBlockSchema.safeParse({ namespace: 'graph', type: 'classBlock', name: 'Old', constructors: [] })
        .success,
    ).toBe(false);
  });

  it('renders member and parameter names separately from declarations, and links to a returned field', () => {
    const size = { x: { kind: 'fixed' as const, value: 420 } };
    const returns = { fields: [{ id: 'itemsField', name: 'items', type: 'T[]' }] };
    expect(graph.FunctionBlockSchema.parse(graph.createFunctionBlock({ name: 'list', returns })).returns).toEqual(
      returns,
    );
    const input = convertReactToInputScene(
      <>
        <ClassBlock
          name="Store"
          size={size}
          constructor={[{ visibility: 'protected', params: ['seed'] }]}
          methods={['clear()', { name: 'read', params: ['id'], returns: 'T', visibility: 'private' }]}
        />
        <FunctionBlock
          name="list"
          size={size}
          position={[450, 0]}
          params={['cursor', { name: 'limit', optional: true, type: 'number', defaultValue: 20 }]}
          returns={returns}
        />
        <Draw
          way={[
            { id: 'itemsField', anchor: 'in' },
            { id: 'itemsField', anchor: 'out' },
          ]}
        />
      </>,
    );
    const { scene } = compileToScene(input);
    const svg = renderToSvg(scene);
    for (const text of [
      '# constructor',
      '(seed)',
      '+ clear',
      '()',
      '- read',
      '(id): T',
      'cursor',
      'limit?',
      'number = 20',
      'items',
      'T[]',
    ]) {
      expect(svg).toContain('>' + text + '</tspan>');
    }
    const path = scene.primitives.at(-1);
    expect(path).toMatchObject({ type: 'path', commands: [{ kind: 'move' }, { kind: 'line' }] });
  });

  it('nests inside Graph with one addressable instance and a private member', () => {
    const input = convertReactToInputScene(
      <Graph>
        <InstanceBlock
          name="cache"
          id="cache"
          className="Cache"
          size={{ x: { kind: 'fixed', value: 240 } }}
          methods={['clear()']}
          attributes={[{ id: 'cache-size', name: 'size', value: 0, visibility: 'private' }]}
        />
        <Draw
          way={[
            { id: 'cache', anchor: 'right' },
            { id: 'cache-size', anchor: 'in' },
          ]}
        />
      </Graph>,
    );
    const svg = renderToSvg(compileToScene(input).scene);
    expect(svg).toContain('- size');
    expect(svg).toContain('+ clear');
  });

  it.each([
    [undefined, 'public', false],
    [true, 'public', true],
    [false, 'protected', false],
    [undefined, 'protected', true],
    [undefined, 'private', true],
  ] as const)('visibility %s with %s members', (showVisibility, visibility, visible) => {
    const input = convertReactToInputScene(
      <ClassBlock
        name="Cache"
        size={{ x: { kind: 'fixed', value: 360 } }}
        showVisibility={showVisibility}
        attributes={[{ name: 'size', visibility }]}
        constructor={[{}]}
        methods={['clear()']}
      />,
    );
    const svg = renderToSvg(compileToScene(input).scene);
    expect(svg.includes('+ clear')).toBe(visible);
    expect(svg.replace(/<[^>]+>/g, '').includes('+ constructor')).toBe(visible);
    expect(svg.includes({ public: '+ ', protected: '# ', private: '- ' }[visibility] + 'size')).toBe(visible);
  });

  it('reorders nonempty sections and connects section, field and nested body drawing IDs', () => {
    const element = (
      <>
        <FunctionBlock
          name="parse"
          id="parse"
          color="#ff0033"
          sectionOrder={['body', 'templates', 'params']}
          hiddenSectionTitles={['body']}
          sectionIds={{ body: 'logic' }}
          params={[{ id: 'source', name: 'source', type: 'string' }]}
          body={['read source', <Node id="nested" text="parse token" />]}
        />
        <Draw
          way={[
            { id: 'logic', anchor: 'left' },
            { id: 'source', anchor: 'in' },
          ]}
        />
        <Draw
          way={[
            { id: 'source', anchor: 'out' },
            { id: 'nested', anchor: 'right' },
          ]}
        />
      </>
    );
    const { scene } = compileToScene(convertReactToInputScene(element));
    const svg = renderToSvg(scene);
    const [incoming, outgoing] = scene.primitives.slice(-2);
    if (incoming.type !== 'path' || outgoing.type !== 'path') throw new Error('Missing connector paths');
    const entry = incoming.commands.at(-1);
    const exit = outgoing.commands[0];
    if (entry?.kind !== 'line' || exit.kind !== 'move') throw new Error('Missing field endpoints');
    expect(exit.to[0]).toBeGreaterThan(entry.to[0]);
    expect(exit.to[1]).toBeCloseTo(entry.to[1]);
    expect(svg).toContain('parse token');
    expect(svg).toContain('Params');
    expect(svg).not.toContain('Body');
    expect(svg.indexOf('parse token')).toBeLessThan(svg.indexOf('Params'));
    expect(svg).not.toContain('Templates');
    expect(svg).toContain('#ff0033');
  });

  it('supports custom sectionTitles orthogonally with hiddenSectionTitles across code entities', () => {
    const fnInput = convertReactToInputScene(
      <FunctionBlock
        name="resolveCoordinate"
        sectionTitles={{ params: '输入参数', body: '解析逻辑', returns: '返回值' }}
        sectionFootnotes={{ body: '注: 源自 resolvePosition' }}
        params={[{ name: 'input', type: 'IRCoordinate' }]}
        body="resolvePosition(input.position, context)"
        returns="CanonicalCoordinate"
      />,
    );
    const fnSvg = renderToSvg(compileToScene(fnInput).scene);
    expect(fnSvg).toContain('输入参数');
    expect(fnSvg).toContain('解析逻辑');
    expect(fnSvg).toContain('返回值');
    expect(fnSvg).toContain('注: 源自 resolvePosition');
    expect(fnSvg).toContain('font-size="12"');
    expect(fnSvg).not.toContain('Params');
    expect(fnSvg).not.toContain('Body');
    expect(fnSvg).not.toContain('Returns');

    const clsInput = convertReactToInputScene(
      <ClassBlock
        name="Box"
        hiddenSectionTitles={false}
        sectionTitles={{ constructor: '构造', staticMethods: '静态方法' }}
        sectionFootnotes={{ constructor: '注: 默认空盒' }}
        constructor={[{ params: ['seed'] }]}
        staticMethods={['empty()']}
      />,
    );
    const clsSvg = renderToSvg(compileToScene(clsInput).scene);
    expect(clsSvg).toContain('构造');
    expect(clsSvg).toContain('静态方法');
    expect(clsSvg).toContain('注: 默认空盒');
    expect(clsSvg).not.toContain('Static Methods');

    const hiddenInput = convertReactToInputScene(
      <FunctionBlock
        name="hidden"
        sectionTitles={{ body: '自定义逻辑' }}
        hiddenSectionTitles={['body']}
        body="return 1"
      />,
    );
    expect(renderToSvg(compileToScene(hiddenInput).scene)).not.toContain('自定义逻辑');
  });

  it('stacks methods and constructors vertically by default and allows sectionFieldDirections overrides', () => {
    const stackedInput = convertReactToInputScene(
      <TypeBlock
        name="Ctx"
        size={{ x: { kind: 'fixed', value: 320 } }}
        methods={['toLocal(world: IRPosition) => IRPosition']}
      />,
    );
    const rowInput = convertReactToInputScene(
      <TypeBlock
        name="Ctx"
        size={{ x: { kind: 'fixed', value: 320 } }}
        sectionFieldDirections={{ methods: 'row' }}
        methods={['toLocal(world: IRPosition) => IRPosition']}
      />,
    );
    const stackedScene = compileToScene(stackedInput).scene;
    const rowScene = compileToScene(rowInput).scene;
    expect(renderToSvg(stackedScene)).toContain('(world: IRPosition) =&gt; IRPosition');
    expect(renderToSvg(rowScene)).not.toContain('(world: IRPosition) =&gt; IRPosition');
  });
});
