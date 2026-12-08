import { resolveCoreProviderDependencies } from '@retikz/core';
import { convertReactToInputScene, Draw, Node } from '@retikz/react';
import * as vanilla from '@retikz/standard-vanilla/block';
import * as standard from '@retikz/standard/block';
import { compileToScene, normalizeScene, renderToSvg } from '@retikz/vanilla';
import { describe, expect, it } from 'vitest';

import {
  ClassBlock,
  FunctionBlock,
  InstanceBlock,
  LogicBlock,
  ModuleBlock,
  ObjectBlock,
  PackageBlock,
  TypeBlock,
} from '../../src/block';

describe('Standard-backed code entities', () => {
  const examples = [
    [
      standard.createObjectBlock({ name: 'defaults', attributes: [{ name: 'enabled', value: false }] }),
      vanilla.objectBlock({ name: 'defaults', attributes: [{ name: 'enabled', value: false }] }),
      <ObjectBlock name="defaults" attributes={[{ name: 'enabled', value: false }]} />,
      '#2563eb',
      'false',
    ],
    [
      standard.createTypeBlock({ name: 'Status', definition: 'ok | error' }),
      vanilla.typeBlock({ name: 'Status', definition: 'ok | error' }),
      <TypeBlock name="Status" definition="ok | error" />,
      '#2563eb',
      'ok | error',
    ],
    [
      standard.createClassBlock({ name: 'Cache', templates: ['T'] }),
      vanilla.classBlock({ name: 'Cache', templates: ['T'] }),
      <ClassBlock name="Cache" templates={['T']} />,
      '#15803d',
      '>T</tspan>',
    ],
    [
      standard.createInstanceBlock({ name: 'cache', className: 'Cache', constructors: [{ params: ['size'] }] }),
      vanilla.instanceBlock({ name: 'cache', className: 'Cache', constructors: [{ params: ['size'] }] }),
      <InstanceBlock name="cache" className="Cache" constructors={[{ params: ['size'] }]} />,
      '#15803d',
      '(size)',
    ],
    [
      standard.createFunctionBlock({ name: 'parse', returns: 'Result', body: 'return result' }),
      vanilla.functionBlock({ name: 'parse', returns: 'Result', body: 'return result' }),
      <FunctionBlock name="parse" returns="Result" body="return result" />,
      '#c2410c',
      'return result',
    ],
    [
      standard.createLogicBlock({ name: 'phase', body: [{ label: 'commit()', value: 'swap current' }] }),
      vanilla.logicBlock({ name: 'phase', body: [{ label: 'commit()', value: 'swap current' }] }),
      <LogicBlock name="phase" body={[{ label: 'commit()', value: 'swap current' }]} />,
      '#7c3aed',
      'swap current',
    ],
    [
      standard.createPackageBlock({
        name: '@retikz/extension',
        entries: [{ name: '.', value: 'extensionContribution' }],
      }),
      vanilla.packageBlock({
        name: '@retikz/extension',
        entries: [{ name: '.', value: 'extensionContribution' }],
      }),
      <PackageBlock name="@retikz/extension" entries={[{ name: '.', value: 'extensionContribution' }]} />,
      '#7c3aed',
      'extensionContribution',
    ],
    [
      standard.createModuleBlock({
        name: 'ribbon',
        exports: [{ name: 'fn', value: 'defineRibbonWidthProfile' }],
      }),
      vanilla.moduleBlock({
        name: 'ribbon',
        exports: [{ name: 'fn', value: 'defineRibbonWidthProfile' }],
      }),
      <ModuleBlock name="ribbon" exports={[{ name: 'fn', value: 'defineRibbonWidthProfile' }]} />,
      '#7c3aed',
      'defineRibbonWidthProfile',
    ],
  ] as const;
  it.each(examples)('direct / Vanilla / React compile the same entity', (source, input, element, color, content) => {
    const jsx = convertReactToInputScene(element);
    const authored = { type: 'scene' as const, children: [input] };
    expect(standard.CodeEntitySchema.parse(source)).toEqual(source);
    expect(normalizeScene(jsx).ir.children).toEqual([source]);
    expect(normalizeScene(authored).ir.children).toEqual([source]);
    const direct = compileToScene(
      { type: 'scene', version: 1, children: [source] },
      { compile: resolveCoreProviderDependencies({ contributions: [standard.codeEntityContribution] }) },
    ).scene;
    expect(compileToScene(jsx).scene).toEqual(direct);
    expect(compileToScene(authored).scene).toEqual(direct);
    const svg = renderToSvg(direct);
    expect(svg).toContain(content);
    expect(svg).toContain(color);
  });

  it.each(['attributes', 'methods'])('rejects definition with %s even when empty', key => {
    const input = { ...standard.createTypeBlock({ name: 'A', definition: 'B' }), [key]: [] };
    expect(standard.TypeBlockSchema.safeParse(input).success).toBe(false);
    expect(standard.CodeEntitySchema.safeParse(input).success).toBe(false);
  });

  it('keeps typed entry points exclusive, including previously assigned variables', () => {
    const mixed = { name: 'Mixed', definition: 'A', methods: ['get()'] };
    type Mixed = typeof mixed;
    const isStandardAssignable: Mixed extends Parameters<typeof standard.createTypeBlock>[0] ? true : false = false;
    const isVanillaAssignable: Mixed extends Parameters<typeof vanilla.typeBlock>[0] ? true : false = false;
    const isReactAssignable: Mixed extends Parameters<typeof TypeBlock>[0] ? true : false = false;
    expect([isStandardAssignable, isVanillaAssignable, isReactAssignable]).toEqual([false, false, false]);
    expect(standard.TypeBlockSchema.safeParse(mixed).success).toBe(false);
  });

  it('allows name alone and composes structural sections without a definition', () => {
    expect(standard.TypeBlockSchema.safeParse(standard.createTypeBlock({ name: 'Empty' })).success).toBe(true);
    const props = {
      name: 'Index',
      templates: ['T'],
      note: 'extends Base',
      attributes: ['size'],
      methods: ['get()'],
    };
    const source = standard.createTypeBlock(props);
    expect(standard.TypeBlockSchema.parse(source)).toEqual(source);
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
      expect(standard.TypeBlockSchema.safeParse({ ...source, ...extra }).success).toBe(false);
    }
  });

  it('rejects fields and section keys from other entity kinds', () => {
    const src = standard.createFunctionBlock({ name: 'fn' });
    expect(standard.ClassBlockSchema.safeParse(src).success).toBe(false);
    for (const extra of [
      { attributes: [] },
      { sectionOrder: ['methods'] },
      { sectionOrder: ['params', 'params'] },
      { sectionIds: { methods: 'm' } },
    ]) {
      expect(standard.FunctionBlockSchema.safeParse({ ...src, ...extra }).success).toBe(false);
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
    const source = standard.createClassBlock(props);
    expect(standard.ClassBlockSchema.parse(source)).toEqual(source);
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
      standard.ClassBlockSchema.safeParse({ namespace: 'standard', type: 'classBlock', name: 'Old', constructors: [] })
        .success,
    ).toBe(false);
  });

  it('renders member and parameter names separately from declarations, and links to a returned field', () => {
    const size = { x: { kind: 'fixed' as const, value: 420 } };
    const returns = { fields: [{ id: 'itemsField', name: 'items', type: 'T[]' }] };
    expect(standard.FunctionBlockSchema.parse(standard.createFunctionBlock({ name: 'list', returns })).returns).toEqual(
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

  it('supports structured body fields mixed with text and drawings across direct, Vanilla, and React', () => {
    const directSource = standard.createFunctionBlock({
      name: 'resolveNode',
      size: { x: { kind: 'fixed', value: 460 } },
      body: [
        'merge defaults',
        { id: 'shapeStep', label: 'resolveNodeShape', value: 'bind shape' },
        { id: 'valueStep', value: 'fold scale' },
        { type: 'node', id: 'bodyNode', text: 'inner node' },
      ],
    });
    const vanillaInput = {
      type: 'scene' as const,
      children: [
        vanilla.functionBlock({
          name: 'resolveNode',
          size: { x: { kind: 'fixed', value: 460 } },
          body: [
            'merge defaults',
            { id: 'shapeStep', label: 'resolveNodeShape', value: 'bind shape' },
            { id: 'valueStep', value: 'fold scale' },
            { type: 'node', id: 'bodyNode', text: 'inner node' },
          ],
        }),
      ],
    };
    const jsx = convertReactToInputScene(
      <FunctionBlock
        name="resolveNode"
        size={{ x: { kind: 'fixed', value: 460 } }}
        body={[
          'merge defaults',
          { id: 'shapeStep', label: 'resolveNodeShape', value: 'bind shape' },
          { id: 'valueStep', value: 'fold scale' },
          <Node id="bodyNode" text="inner node" />,
        ]}
      />,
    );
    expect(normalizeScene(jsx).ir.children).toEqual([directSource]);
    expect(normalizeScene(vanillaInput).ir.children).toEqual([directSource]);

    const connected = convertReactToInputScene(
      <>
        <FunctionBlock
          name="resolveNode"
          size={{ x: { kind: 'fixed', value: 460 } }}
          body={[
            'merge defaults',
            { id: 'shapeStep', label: 'resolveNodeShape', value: 'bind shape' },
            { id: 'valueStep', value: 'fold scale' },
          ]}
        />
        <Draw
          way={[
            { id: 'shapeStep', anchor: 'out' },
            { id: 'valueStep', anchor: 'in' },
          ]}
        />
      </>,
    );
    const { scene } = compileToScene(connected);
    const svg = renderToSvg(scene);
    for (const text of ['merge defaults', 'resolveNodeShape', 'bind shape', 'fold scale'])
      expect(svg).toContain('>' + text + '</tspan>');
    expect(scene.primitives.at(-1)).toMatchObject({ type: 'path', commands: [{ kind: 'move' }, { kind: 'line' }] });
  });

  it('expands multi-section body in sectionOrder, respects title/direction defaults, and connects across sections', () => {
    const element = (
      <>
        <FunctionBlock
          name="resolveNode"
          size={{ x: { kind: 'fixed', value: 360 } }}
          sectionOrder={['body', 'params']}
          sectionFieldDirections={{ body: 'column' }}
          params={[{ name: 'source', type: 'IRNode' }]}
          body={{
            sections: [
              {
                id: 'secColors',
                title: '1. Colors',
                items: ['resolve primary colors', { id: 'contrast', label: 'contrast', value: 'derive text color' }],
              },
              {
                id: 'secShapes',
                footnote: 'pseudo note',
                fieldDirection: 'row',
                items: [
                  { id: 'shapeCall', label: 'shape', value: 'bind' },
                  <Node id="nestedInSection" text="inline node" />,
                ],
              },
            ],
          }}
        />
        <Draw
          way={[
            { id: 'secColors', anchor: 'left' },
            { id: 'shapeCall', anchor: 'in' },
          ]}
        />
        <Draw
          way={[
            { id: 'shapeCall', anchor: 'out' },
            { id: 'nestedInSection', anchor: 'right' },
          ]}
        />
      </>
    );
    const { scene } = compileToScene(convertReactToInputScene(element));
    const svg = renderToSvg(scene);
    expect(svg).toContain('>1. Colors</tspan>');
    expect(svg).not.toContain('>Body</tspan>');
    expect(svg).toContain('>pseudo note</tspan>');
    expect(svg).toContain('>inline node</tspan>');
    expect(svg.indexOf('1. Colors')).toBeLessThan(svg.indexOf('Params'));
    expect(svg.indexOf('inline node')).toBeLessThan(svg.indexOf('Params'));
    expect(scene.primitives.slice(-2).every(p => p.type === 'path')).toBe(true);
  });

  it('keeps direct/Vanilla/React parity for body.sections, honors heading & direction precedence, and flattens Fragments', () => {
    const sections = [
      {
        title: 'Part A',
        items: [{ label: 'longFieldLabelName', value: 'inherited column value' }],
      },
      {
        title: 'Part B',
        hideTitle: false,
        fieldDirection: 'row' as const,
        items: [{ label: 'longFieldLabelName', value: 'row value' }],
      },
      {
        hideTitle: false,
        items: [{ label: 'longFieldLabelName', value: 'field column override', direction: 'column' as const }],
      },
    ];
    const directSource = standard.createFunctionBlock({
      name: 'parity',
      size: { x: { kind: 'fixed', value: 320 } },
      sectionFieldDirections: { body: 'column' },
      hiddenSectionTitles: ['body'],
      body: { sections },
    });
    const vanillaScene = {
      type: 'scene' as const,
      children: [
        vanilla.functionBlock({
          name: 'parity',
          size: { x: { kind: 'fixed', value: 320 } },
          sectionFieldDirections: { body: 'column' },
          hiddenSectionTitles: ['body'],
          body: { sections },
        }),
      ],
    };
    const jsx = convertReactToInputScene(
      <FunctionBlock
        name="parity"
        size={{ x: { kind: 'fixed', value: 320 } }}
        sectionFieldDirections={{ body: 'column' }}
        hiddenSectionTitles={['body']}
        body={{ sections }}
      />,
    );
    expect(normalizeScene(jsx).ir.children).toEqual([directSource]);
    expect(normalizeScene(vanillaScene).ir.children).toEqual([directSource]);

    const svg = renderToSvg(compileToScene(jsx).scene);
    // Part A inherits hiddenSectionTitles=['body'] -> hidden; Part B overrides hideTitle=false -> visible; untitled stays hidden (never prints 'Body')
    expect(svg).not.toContain('>Part A</tspan>');
    expect(svg).toContain('>Part B</tspan>');
    expect(svg).not.toContain('>Body</tspan>');
    // Column sections keep full long label, while row override ellipsizes it at 320px width
    expect(svg).toContain('>longFieldLabelName</tspan>');
    expect(svg).toContain('…');

    // Multi-child Fragment inside body.sections[i].items flattens cleanly
    const fragSvg = renderToSvg(
      compileToScene(
        convertReactToInputScene(
          <FunctionBlock
            name="withFrag"
            body={{
              sections: [
                {
                  title: 'Diagrams',
                  items: [
                    <>
                      <Node id="f1" text="frag-one" />
                      <Node id="f2" text="frag-two" />
                    </>,
                  ],
                },
              ],
            }}
          />,
        ),
      ).scene,
    );
    expect(fragSvg).toContain('>frag-one</tspan>');
    expect(fragSvg).toContain('>frag-two</tspan>');
  });

  it('controls LogicBlock heading defaults, supports embedded drawings, and links to body fields', () => {
    const baseProps = {
      name: 'phase',
      size: { x: { kind: 'fixed' as const, value: 320 } },
      sectionFieldDirections: { body: 'column' as const },
      body: [{ id: 'commitRow', label: 'commit()', value: 'swap current' }, <Node id="inner" text="guard" />],
    };
    const defaultSvg = renderToSvg(
      compileToScene(
        convertReactToInputScene(
          <>
            <LogicBlock {...baseProps} />
            <Draw
              way={[
                { id: 'commitRow', anchor: 'out' },
                { id: 'inner', anchor: 'right' },
              ]}
            />
          </>,
        ),
      ).scene,
    );
    // Badge is "Logic" once; single-section body heading is hidden by default
    expect(defaultSvg.match(/>Logic<\/tspan>/g)?.length).toBe(1);
    expect(defaultSvg).toContain('>commit()</tspan>');
    expect(defaultSvg).toContain('>swap current</tspan>');
    expect(defaultSvg).toContain('>guard</tspan>');

    // Explicit sectionTitles.body renders the custom heading without needing hiddenSectionTitles=false
    const titledSvg = renderToSvg(
      compileToScene(convertReactToInputScene(<LogicBlock {...baseProps} sectionTitles={{ body: 'Transitions' }} />))
        .scene,
    );
    expect(titledSvg).toContain('>Transitions</tspan>');

    // Explicit hiddenSectionTitles=false reveals the default "Logic" section title
    const shownSvg = renderToSvg(
      compileToScene(convertReactToInputScene(<LogicBlock {...baseProps} hiddenSectionTitles={false} />)).scene,
    );
    expect(shownSvg.match(/>Logic<\/tspan>/g)?.length).toBe(2);
  });

  it('supports PackageBlock and ModuleBlock sections, ordering, headings, direction overrides, and cross-card connectors', () => {
    const element = (
      <>
        <PackageBlock
          id="pkg-ext"
          name="@retikz/extension"
          note="v0.1.0"
          size={{ x: { kind: 'fixed', value: 280 } }}
          sectionOrder={['entries', 'modules', 'exports', 'dependencies']}
          sectionIds={{ exports: 'pkgExports' }}
          sectionTitles={{ entries: '子路径入口', modules: '子模块', exports: '包级导出' }}
          sectionFootnotes={{ exports: '汇总全部扩展 provider' }}
          hiddenSectionTitles={['dependencies']}
          dependencies={['@retikz/core']}
          entries={[{ id: 'entry-main', name: '.', value: '根入口' }]}
          modules={[{ id: 'mod-ribbon', name: 'ribbon', value: '变宽带状路径' }]}
          exports={[{ id: 'exp-all', name: 'extensionContribution' }]}
        />
        <ModuleBlock
          id="mod-ribbon-card"
          name="ribbon"
          position={[340, 0]}
          size={{ x: { kind: 'fixed', value: 260 } }}
          sectionFieldDirections={{ exports: 'column' }}
          imports={[{ id: 'imp-core', name: '@retikz/core' }]}
          modules={['profiles/', 'caps/']}
          exports={[{ id: 'exp-profile', name: 'defineRibbonWidthProfile', value: '(def) => Definition' }]}
          internals={['sampleCenterline']}
        />
        <Draw
          way={[
            { id: 'mod-ribbon', anchor: 'out' },
            { id: 'imp-core', anchor: 'in' },
          ]}
        />
        <Draw
          way={[
            { id: 'pkgExports', anchor: 'right' },
            { id: 'exp-profile', anchor: 'in' },
          ]}
        />
      </>
    );
    const { scene } = compileToScene(convertReactToInputScene(element));
    const svg = renderToSvg(scene);
    for (const text of [
      '>Package</tspan>',
      '>Module</tspan>',
      '>v0.1.0</tspan>',
      '>子路径入口</tspan>',
      '>子模块</tspan>',
      '>包级导出</tspan>',
      '>汇总全部扩展 provider</tspan>',
      '>@retikz/core</tspan>',
      '>extensionContribution</tspan>',
      '>Imports</tspan>',
      '>Exports</tspan>',
      '>Internals</tspan>',
      '>defineRibbonWidthProfile</tspan>',
      '>(def) =&gt; Definition</tspan>',
      '>sampleCenterline</tspan>',
      '#7c3aed',
    ]) {
      expect(svg).toContain(text);
    }
    expect(svg).not.toContain('>Dependencies</tspan>');
    expect(svg.indexOf('子路径入口')).toBeLessThan(svg.indexOf('子模块'));
    expect(svg.indexOf('子模块')).toBeLessThan(svg.indexOf('包级导出'));
    const [link1, link2] = scene.primitives.slice(-2);
    expect(link1).toMatchObject({ type: 'path', commands: [{ kind: 'move' }, { kind: 'line' }] });
    expect(link2).toMatchObject({ type: 'path', commands: [{ kind: 'move' }, { kind: 'line' }] });
  });
});
