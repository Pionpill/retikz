import { DEFAULT_CANONICAL_THEME, resolveCoreProviderDependencies } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import * as Graph from '../../src';
import { compileTestResult } from '../helpers/compilation';
import { primitivesOf } from './test-utils';

const compileGraph = (source: unknown) => {
  const graph = Graph.GraphSchema.parse(source);
  const definitions = resolveCoreProviderDependencies({
    contributions: [{ roots: [Graph.graphProviderKey], providers: Graph.createGraphProviders() }],
  });

  return compileTestResult({ type: 'scene', version: 1, children: [graph] }, { ...definitions, padding: 0 });
};

const fillsOf = (output: ReturnType<typeof compileGraph>): Array<unknown> =>
  primitivesOf(output.scene.primitives).flatMap(primitive => ('fill' in primitive ? [primitive.fill] : []));

describe('Graph 默认并规则 Source 片段', () => {
  it('经过 Standard 的内容槽投影 Graph 默认值，但不修改作者显式指定的 Block 外观', () => {
    const entity = { namespace: 'graph', type: 'entity', role: 'activity', position: [0, 0] };
    const source = {
      namespace: 'graph',
      type: 'graph',
      defaultGraph: { block: { cornerRadius: 8 }, entity: { style: { color: '#123456' } } },
      children: [
        {
          namespace: 'standard',
          type: 'block',
          cornerRadius: 2,
          children: [
            { namespace: 'standard', type: 'blockHeader', prefix: entity },
            { namespace: 'standard', type: 'blockSection', summary: entity },
          ],
        },
      ],
    };
    const graph = Graph.GraphSchema.parse(source);
    const projected = Graph.resolveGraph(graph, Graph.resolveGraphDefinitionOptions());
    const styled = { style: { color: '#123456' } };
    expect(projected).toMatchObject([{ cornerRadius: 2, children: [{ prefix: styled }, { summary: styled }] }]);
    expect(
      Graph.GraphSchema.safeParse({
        ...source,
        children: [{ namespace: 'standard', type: 'blockHeader', prefix: { ...entity, role: 42 } }],
      }).success,
    ).toBe(false);
  });

  it('由 Graph 宿主把具名主题外观投影到 Standard 根，显式字段优先', () => {
    const source = Graph.GraphSchema.parse({
      namespace: 'graph',
      type: 'graph',
      children: [{ namespace: 'standard', type: 'block', border: { stroke: '#abcdef' } }],
    });
    const definition = Graph.defineGraphTheme({
      name: 'diagram',
      resolve: () => ({
        defaults: { block: { cornerRadius: 14, border: { stroke: '#111111' } } },
      }),
    });
    const result = Graph.resolveGraph(
      source,
      Graph.resolveGraphDefinitionOptions({ graphThemeDefinitions: [definition] }),
      { ...DEFAULT_CANONICAL_THEME, name: 'diagram' },
    );
    expect(result[0]).toMatchObject({
      namespace: 'standard',
      type: 'block',
      cornerRadius: 14,
      border: { stroke: '#abcdef' },
    });
  });

  it.each([{}, { entity: { style: { font: {} }, layout: {} } }])(
    '当 Graph 没有贡献字体值时，保持 Core Node 字体默认有效',
    defaultGraph => {
      const output = compileGraph({
        namespace: 'graph',
        type: 'graph',
        defaults: { node: { style: { font: { family: 'monospace', size: 31, weight: 700 } } } },
        defaultGraph,
        children: [{ namespace: 'graph', type: 'entity', role: 'activity', position: [0, 0], text: 'Inherited' }],
      });
      const text = primitivesOf(output.scene.primitives).find(primitive => primitive.type === 'text');

      expect(text).toMatchObject({ fontFamily: 'monospace', fontSize: 31, fontWeight: 700 });
    },
  );

  it('不会具体化空默认组中缺少的字体或标记', () => {
    const defaults = Graph.mergeGraphDefaults(undefined, {
      entity: { style: { font: {} }, layout: {} },
      relation: { style: {}, labelFont: {}, sourceMarker: {}, targetMarker: {} },
    });

    expect(defaults?.entity).toEqual({});
    expect(defaults?.relation).toEqual({});
  });

  it('忽略空的 Node 字体并替换非空字体，同时按字段完成标签字体', () => {
    const project = (font: Record<string, unknown>) => {
      const source = Graph.GraphSchema.parse({
        namespace: 'graph',
        type: 'graph',
        defaultGraph: {
          entity: { style: { font: { family: 'serif', weight: 700 } } },
          relation: { labelFont: { family: 'serif', weight: 700 } },
        },
        children: [
          { namespace: 'graph', type: 'entity', id: 'a', role: 'activity', position: [0, 0], style: { font } },
          {
            namespace: 'graph',
            type: 'relation',
            role: 'dependency',
            source: { id: 'a' },
            target: { id: 'b' },
            labelFont: font,
          },
        ],
      });
      return Graph.resolveGraph(source, Graph.resolveGraphDefinitionOptions());
    };

    expect(project({})[0]).toMatchObject({ style: { font: { family: 'serif', weight: 700 } } });
    expect(
      Graph.mergeGraphDefaults(
        { entity: { style: { font: { family: 'serif', weight: 700 } } } },
        { entity: { style: { font: { size: undefined } } } },
      ),
    ).toMatchObject({ entity: { style: { font: { family: 'serif', weight: 700 } } } });

    const replaced = project({ size: 20 });

    expect(Graph.EntitySchema.parse(replaced[0]).style?.font).toEqual({ size: 20 });
    expect(replaced[1]).toMatchObject({ labelFont: { family: 'serif', weight: 700, size: 20 } });
  });

  it('接受源形状的 Graph 默认值和有序规则，并保留其 JSON 形式', () => {
    const source = {
      namespace: 'graph',
      type: 'graph',
      defaultGraph: {
        entity: {
          style: { color: '#2563eb', font: { size: 14 } },
          layout: { textAlign: 'middle', minimumSize: { width: 100 } },
        },
        relation: { style: { strokeWidth: 2 }, labelFont: { size: 12 } },
        group: { border: { stroke: '#64748b' } },
        block: { cornerRadius: 6 },
      },
      graphRules: [{ type: 'entity', selector: { status: 'error' }, style: { color: '#dc2626' } }],
      children: [],
    };

    const parsed = Graph.GraphSchema.parse(source);

    expect(parsed).toEqual({ ...source, position: [0, 0] });
    expect(JSON.parse(JSON.stringify(parsed))).toEqual({ ...source, position: [0, 0] });
  });

  it('接受 Relation 规则破折号结构，而不打开标记结构', () => {
    const source = {
      namespace: 'graph',
      type: 'graph',
      graphRules: [{ type: 'relation', selector: { status: 'disabled' }, structure: { dashPattern: [6, 4] } }],
      children: [],
    };

    expect(Graph.GraphSchema.parse(source)).toEqual({ ...source, position: [0, 0] });
    expect(
      Graph.GraphSchema.safeParse({
        ...source,
        graphRules: [{ type: 'relation', selector: { status: 'disabled' }, structure: { sourceMarker: false } }],
      }).success,
    ).toBe(false);
    expect(
      Graph.GraphSchema.safeParse({
        ...source,
        graphRules: [{ type: 'relation', selector: { status: 'disabled' }, structure: { dashPattern: false } }],
      }).success,
    ).toBe(false);
  });

  it('由于确切的未知键问题而拒绝删除的 graphTheme 根', () => {
    const result = Graph.GraphSchema.safeParse({
      namespace: 'graph',
      type: 'graph',
      graphTheme: { rules: [{ type: 'entity', appearance: { color: '#dc2626' } }] },
      children: [],
    });

    expect(result.success).toBe(false);

    if (result.success) return;

    expect(result.error.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'unrecognized_keys',
          path: [],
          keys: expect.arrayContaining(['graphTheme']),
        }),
      ]),
    );
  });

  it('拒绝 graphRules 项路径中删除的外观规则字段', () => {
    const result = Graph.GraphSchema.safeParse({
      namespace: 'graph',
      type: 'graph',
      graphRules: [{ type: 'entity', selector: { status: 'error' }, appearance: { color: '#dc2626' } }],
      children: [],
    });

    expect(result.success).toBe(false);

    if (result.success) return;

    expect(result.error.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'unrecognized_keys',
          path: ['graphRules', 0],
          keys: expect.arrayContaining(['appearance']),
        }),
      ]),
    );
  });

  it.each([
    {
      name: 'Entity padding in style',
      source: {
        namespace: 'graph',
        type: 'graph',
        defaultGraph: { entity: { style: { padding: 4 } } },
        children: [],
      },
      path: ['defaultGraph', 'entity', 'style'],
      key: 'padding',
    },
    {
      name: 'Relation fill in style',
      source: {
        namespace: 'graph',
        type: 'graph',
        defaultGraph: { relation: { style: { fill: '#ffffff' } } },
        children: [],
      },
      path: ['defaultGraph', 'relation', 'style'],
      key: 'fill',
    },
    {
      name: 'Entity rule layout',
      source: {
        namespace: 'graph',
        type: 'graph',
        graphRules: [{ type: 'entity', layout: { textAlign: 'middle' }, style: { color: '#2563eb' } }],
        children: [],
      },
      path: ['graphRules', 0],
      key: 'layout',
    },
  ])('拒绝 $name 并指向违规字段', ({ source, path, key }) => {
    const result = Graph.GraphSchema.safeParse(source);

    expect(result.success).toBe(false);

    if (result.success) return;

    expect(result.error.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'unrecognized_keys',
          path,
          keys: expect.arrayContaining([key]),
        }),
      ]),
    );
  });

  it('在规则之前应用 Graph 默认值，并在主题 Scope 中保持显式 Entity 样式最高', () => {
    const createSource = (entity: Record<string, unknown>) => ({
      namespace: 'graph',
      type: 'graph',
      defaultGraph: { entity: { style: { fill: '#111111' } } },
      graphRules: [{ type: 'entity', selector: { status: 'error' }, style: { fill: '#ff0000' } }],
      children: [
        {
          type: 'scope',
          theme: { mode: 'dark' },
          children: [
            {
              namespace: 'graph',
              type: 'entity',
              id: 'entity',
              role: 'activity',
              position: [0, 0],
              text: 'Entity',
              ...entity,
            },
          ],
        },
      ],
    });

    const defaultOutput = compileGraph(createSource({}));
    const ruleOutput = compileGraph(createSource({ status: 'error' }));
    const explicitOutput = compileGraph(createSource({ status: 'error', style: { fill: '#0000ff' } }));

    expect(fillsOf(defaultOutput)).toContain('#111111');
    expect(fillsOf(defaultOutput)).not.toContain('#ff0000');
    expect(fillsOf(ruleOutput)).toContain('#ff0000');
    expect(fillsOf(ruleOutput)).not.toContain('#111111');
    expect(fillsOf(explicitOutput)).toContain('#0000ff');
    expect(fillsOf(explicitOutput)).not.toContain('#ff0000');
  });

  it('使用后代 Group 和 Block shell 的传入祖先默认值', () => {
    const output = compileGraph({
      namespace: 'graph',
      type: 'graph',
      defaultGraph: {
        group: { background: { fill: '#111111' } },
        block: { background: { fill: '#222222' } },
      },
      children: [
        {
          namespace: 'graph',
          type: 'group',
          id: 'outer-group',
          defaultGraph: { group: { background: { fill: '#333333' } } },
          children: [{ namespace: 'graph', type: 'group', id: 'inner-group', children: [] }],
        },
        {
          namespace: 'standard',
          type: 'block',
          id: 'outer-block',
          children: [
            { namespace: 'standard', type: 'block', id: 'inner-block', background: { fill: '#444444' }, children: [] },
          ],
        },
      ],
    });
    const fills = fillsOf(output);

    expect(fills.filter(fill => fill === '#111111')).toHaveLength(1);
    expect(fills.filter(fill => fill === '#222222')).toHaveLength(1);
    expect(fills.filter(fill => fill === '#333333')).toHaveLength(1);
    expect(fills.filter(fill => fill === '#444444')).toHaveLength(1);
  });

  it('当投影 Graph 默认值时，保持未知复合有效负载不透明', () => {
    const opaque = {
      namespace: 'custom',
      type: 'opaque',
      payload: {
        namespace: 'graph',
        type: 'entity',
        role: 'activity',
        text: 'Hidden',
      },
    };
    const source = Graph.GraphSchema.parse({
      namespace: 'graph',
      type: 'graph',
      defaultGraph: { entity: { style: { fill: '#111111' } } },
      graphRules: [],
      children: [opaque],
    });

    const projected = Graph.resolveGraph(source, Graph.resolveGraphDefinitionOptions());

    expect(projected[0]).toEqual(opaque);
  });

  it('应用关系样式默认值而不更改角色拥有的标记结构', () => {
    const source = {
      namespace: 'graph',
      type: 'graph',
      defaultGraph: {
        relation: {
          style: { stroke: '#123456', strokeWidth: 2 },
          targetMarker: { color: '#123456' },
        },
      },
      children: [
        { namespace: 'graph', type: 'entity', id: 'source', role: 'activity', position: [0, 0], text: 'Source' },
        { namespace: 'graph', type: 'entity', id: 'target', role: 'activity', position: [100, 0], text: 'Target' },
        {
          namespace: 'graph',
          type: 'relation',
          source: { id: 'source' },
          target: { id: 'target' },
          role: 'dependency',
        },
      ],
    };
    const output = compileGraph(source);
    const baseline = compileGraph({ ...source, defaultGraph: undefined });
    const paths = primitivesOf(output.scene.primitives).filter(primitive => primitive.type === 'path');
    const baselinePaths = primitivesOf(baseline.scene.primitives).filter(primitive => primitive.type === 'path');

    expect(paths).toEqual(expect.arrayContaining([expect.objectContaining({ stroke: '#123456', strokeWidth: 2 })]));
    expect(paths).toHaveLength(baselinePaths.length);
    expect(paths.map(path => path.dashPattern)).toEqual(baselinePaths.map(path => path.dashPattern));
  });

  it('在不更改标记系列的情况下投影匹配的 Relation 规则破折号结构', () => {
    const output = compileGraph({
      namespace: 'graph',
      type: 'graph',
      graphRules: [{ type: 'relation', selector: { status: 'disabled' }, structure: { dashPattern: [2, 1] } }],
      children: [
        { namespace: 'graph', type: 'entity', id: 'source', role: 'activity', position: [0, 0], text: 'Source' },
        { namespace: 'graph', type: 'entity', id: 'target', role: 'activity', position: [100, 0], text: 'Target' },
        {
          namespace: 'graph',
          type: 'relation',
          id: 'relation',
          source: { id: 'source' },
          target: { id: 'target' },
          role: 'dependency',
          status: 'disabled',
        },
      ],
    });
    const relationPath = primitivesOf(output.scene.primitives).find(
      primitive => primitive.type === 'path' && primitive.id === 'relation',
    );

    expect(relationPath).toMatchObject({ dashPattern: [2, 1], arrowEnd: { shape: 'straightBarb' } });
  });
});
