import { CoordinateSchema, PlotSchema } from '@retikz/plot';
import { describe, expect, it } from 'vitest';

import { normalizePlot, normalizePlotDeclarations, renderPlot } from '../../../src';

describe('normalizePlot', () => {
  it('普通输入没有坐标、组合或空间简写时不会产生无效 Source', () => {
    expect(() => normalizePlot({ data: { reference: 'rows' }, scales: [], facets: [], marks: [] })).toThrow(
      /coordinate.*composition/,
    );
  });
  it('保留独立的 root 与 marks 数据执行配置', () => {
    const spec = normalizePlot({
      data: { reference: 'rows' },
      coordinate: { type: 'cartesian2D' },
      dataExecution: { root: { mode: 'hybrid', external: 'sql' }, marks: { mode: 'builtin' } },
      scales: [],
      marks: [{ type: 'point', encodings: { position: { x: { field: 'x' }, y: { field: 'y' } } } }],
    });
    expect(spec.dataExecution).toEqual({ root: { mode: 'hybrid', external: 'sql' }, marks: { mode: 'builtin' } });
    expect(PlotSchema.parse(spec).dataExecution).toEqual(spec.dataExecution);
  });
  it('保持 Polar Source 稀疏并保留显式零值', () => {
    const source = normalizePlot({
      data: { reference: 'polar' },
      scales: [
        { type: 'point', name: 'angle' },
        { type: 'linear', name: 'radius' },
      ],
      coordinate: { type: 'polar2D', angle: 'angle', radius: 'radius' },
      marks: [],
    });

    expect(source.coordinate).toEqual({ type: 'polar2D', angle: 'angle', radius: 'radius' });
    expect(CoordinateSchema.parse(JSON.parse(JSON.stringify(source.coordinate)))).toEqual({
      ...source.coordinate,
      startAngle: 0,
      endAngle: 360,
      innerRadius: 0,
    });

    const explicit = normalizePlot({
      data: { reference: 'polar' },
      scales: [
        { type: 'point', name: 'angle' },
        { type: 'linear', name: 'radius' },
      ],
      coordinate: { type: 'polar2D', angle: 'angle', radius: 'radius', startAngle: 0, endAngle: 0, innerRadius: 0 },
      marks: [],
    });

    expect(explicit.coordinate).toMatchObject({ startAngle: 0, endAngle: 0, innerRadius: 0 });
  });

  it('保留显式 ratio domain padding', () => {
    const spec = normalizePlot({
      data: { reference: 'sales' },
      coordinate: { type: 'cartesian2D' },
      scales: [
        {
          type: 'linear',
          name: 'x',
          domainPadding: { kind: 'ratio', lower: 0.1, upper: 0.2 },
        },
      ],
      marks: [],
    });

    expect(spec.scales).toContainEqual({
      type: 'linear',
      name: 'x',
      domainPadding: { kind: 'ratio', lower: 0.1, upper: 0.2 },
    });
  });

  it('透明保留 Polar coordinate 与插值敏感 mark override', () => {
    const spec = normalizePlot({
      data: { reference: 'polar' },
      scales: [
        { type: 'point', name: 'angle' },
        { type: 'linear', name: 'radius' },
      ],
      coordinate: {
        type: 'polar2D',
        angle: 'angle',
        radius: 'radius',
        interpolation: 'chord',
      },
      marks: [],
    });
    const declaration = normalizePlotDeclarations(
      {
        declarations: [
          {
            kind: 'path-mark',
            props: {
              encodings: { position: { x: { field: 'angle' }, y: { field: 'radius' } } },
              properties: { interpolation: 'polar' },
            },
            path: [0],
          },
          {
            kind: 'interval-mark',
            props: {
              encodings: { position: { x: { field: 'angle' }, y: { field: 'radius' } } },
              properties: { interpolation: 'chord' },
            },
            path: [1],
          },
          {
            kind: 'path-mark',
            props: {
              encodings: {
                from: { x: 'sourceAngle', y: 'sourceRadius' },
                to: { x: 'targetAngle', y: 'targetRadius' },
              },
              properties: { interpolation: 'chord' },
            },
            path: [3],
          },
        ],
        runtimeSources: [],
      },
      { data: { reference: 'polar' }, mode: 'plot-root' },
    );

    expect(spec.coordinate).toMatchObject({ interpolation: 'chord' });
    expect(declaration.fragment.marks).toMatchObject([
      { type: 'path', properties: { interpolation: 'polar' } },
      { type: 'interval', properties: { interpolation: 'chord' } },
      { type: 'path', properties: { interpolation: 'chord' } },
    ]);
  });

  it('保留 Point placement 并让 plain 与 declaration authoring 形成同形 IR', () => {
    const placement = {
      adjustments: [
        { kind: 'jitter' as const, params: { role: 'x', span: { kind: 'ratio' as const, value: 0.6 }, seed: 7 } },
      ],
    };
    const plain = normalizePlot({
      data: { reference: 'points' },
      scales: [
        { type: 'point', name: 'x' },
        { type: 'linear', name: 'y' },
      ],
      coordinate: { type: 'cartesian2D', x: 'x', y: 'y' },
      marks: [
        {
          type: 'point',
          properties: { placement },
          encodings: { position: { x: { field: 'category' }, y: { field: 'value' } } },
        },
      ],
    });
    const declaration = normalizePlotDeclarations(
      {
        declarations: [
          {
            kind: 'point-mark',
            props: {
              encodings: { position: { x: { field: 'category' }, y: { field: 'value' } } },
              properties: { placement },
            },
            path: [0],
          },
        ],
        runtimeSources: [],
      },
      { data: { reference: 'points' }, mode: 'plot-root' },
    );

    expect(declaration.fragment.marks?.[0]).toEqual(plain.marks[0]);
    expect(plain.marks[0]).toMatchObject({ properties: { placement } });
  });

  it('从 plain authoring input 创建 schema-valid IRPlot 并保留显式 identity', () => {
    const input = {
      id: 'sales',
      data: { reference: 'sales' },
      scales: [
        { type: 'linear' as const, name: 'x' },
        { type: 'linear' as const, name: 'y' },
      ],
      coordinate: { type: 'cartesian2D' as const, x: 'x', y: 'y' },
      marks: [
        {
          type: 'point' as const,
          id: 'points',
          encodings: { position: { x: { field: 'month' }, y: { field: 'revenue' } } },
        },
      ],
      guides: [{ type: 'axis' as const, id: 'revenue-axis', dimension: 'y' as const }],
    };
    const snapshot = structuredClone(input);

    const spec = normalizePlot(input);

    expect(spec).toMatchObject({
      namespace: 'plot',
      type: 'plot',
      id: 'sales',
      marks: [{ id: 'points' }],
      guides: [{ id: 'revenue-axis' }],
    });
    expect(() => PlotSchema.parse(spec)).not.toThrow();
    expect(input).toEqual(snapshot);
  });

  it('展开 facet sugar 且不修改嵌套输入', () => {
    const input = {
      data: { reference: 'sales' },
      scales: [],
      facets: [{ id: 'sales', row: 'channel', column: { field: 'region', order: ['north', 'south'] } }],
      marks: [
        {
          type: 'path' as const,
          facetId: 'sales',
          encodings: { position: { x: { field: 'month' }, y: { field: 'revenue' } } },
        },
      ],
      guides: [{ type: 'axis' as const, facetId: 'sales', dimension: 'y' as const, grid: true }],
    };
    const snapshot = structuredClone(input);

    const spec = normalizePlot(input);

    expect(spec.composition).toEqual({
      defaultView: 'salesPanel',
      views: [{ id: 'salesPanel', coordinate: { type: 'cartesian2D' } }],
      arrangements: [
        {
          kind: 'facet',
          id: 'sales',
          view: 'salesPanel',
          row: { field: 'channel' },
          column: { field: 'region', order: ['north', 'south'] },
        },
      ],
    });
    expect(spec.marks[0]).toMatchObject({ type: 'path', coordinateView: 'salesPanel' });
    expect(spec.guides?.[0]).toMatchObject({ type: 'axis', coordinateView: 'salesPanel' });
    expect(JSON.stringify(spec)).not.toContain('facetId');
    expect(input).toEqual(snapshot);
  });

  it('保留 Plot-only facet template、panel coordinate 与 view id template', () => {
    const scales = [
      { type: 'point' as const, name: 'xScale' },
      { type: 'linear' as const, name: 'yScale', domain: [0, 10] },
    ];
    const spec = normalizePlot({
      data: { reference: 'sales' },
      scales,
      coordinate: { type: 'cartesian2D', x: 'xScale', y: 'yScale' },
      facets: [
        {
          id: 'region',
          row: 'region',
          view: 'regionTemplate',
          coordinate: {
            type: 'polar2D',
            angle: 'xScale',
            radius: 'yScale',
            startAngle: 0,
            endAngle: 360,
            innerRadius: 0,
          },
          viewIdTemplate: '{arrangement}.panel.{row}.{column}',
          empty: 'show',
          header: { row: false },
          resolve: { scale: { x: 'shared' } },
          spacing: { panelGap: 8 },
        },
      ],
      marks: [
        {
          type: 'point',
          facetId: 'region',
          encodings: { position: { x: { field: 'x' }, y: { field: 'y' } } },
        },
      ],
    });

    expect(spec.scales).toEqual(scales);
    expect(spec.composition).toEqual({
      defaultView: 'regionTemplate',
      views: [{ id: 'regionTemplate', coordinate: { type: 'cartesian2D', x: 'xScale', y: 'yScale' } }],
      arrangements: [
        {
          kind: 'facet',
          id: 'region',
          view: 'regionTemplate',
          row: { field: 'region' },
          empty: 'show',
          header: { row: false },
          resolve: { scale: { x: 'shared' } },
          spacing: { panelGap: 8 },
          coordinate: {
            type: 'polar2D',
            angle: 'xScale',
            radius: 'yScale',
            startAngle: 0,
            endAngle: 360,
            innerRadius: 0,
          },
          viewIdTemplate: '{arrangement}.panel.{row}.{column}',
        },
      ],
    });
  });

  it('按 authored order 合并多个 facet composition 并使用首个 template view', () => {
    const spec = normalizePlot({
      data: { reference: 'sales' },
      scales: [],
      coordinate: { type: 'cartesian2D', x: 'xScale', y: 'yScale' },
      facets: [
        { id: 'region', row: 'region', view: 'regionTemplate' },
        { id: 'channel', column: 'channel', view: 'channelTemplate' },
      ],
      marks: [
        {
          type: 'point',
          facetId: 'channel',
          encodings: { position: { x: { field: 'x' }, y: { field: 'y' } } },
        },
      ],
    });

    expect(spec.composition).toMatchObject({
      defaultView: 'regionTemplate',
      views: [{ id: 'regionTemplate' }, { id: 'channelTemplate' }],
      arrangements: [
        { kind: 'facet', id: 'region', view: 'regionTemplate' },
        { kind: 'facet', id: 'channel', view: 'channelTemplate' },
      ],
    });
    expect(spec.marks[0]).toMatchObject({ coordinateView: 'channelTemplate' });
  });

  it.each([
    { xValues: [1, 2], label: '数值' },
    { xValues: ['low', 'high'], label: '类别' },
  ])('plain 与 declaration facet 共同推断 $label 位置尺度', ({ xValues }) => {
    const facet = {
      id: 'sales',
      row: 'channel',
      column: { field: 'region', order: ['north', 'south'] },
      view: 'salesTemplate',
      spacing: { panelGap: 10 },
    };
    const encodings = { position: { x: { field: 'x' }, y: { field: 'y' } } };
    const plain = normalizePlot({
      data: { reference: 'sales' },
      scales: [],
      facets: [facet],
      marks: [{ type: 'point', facetId: facet.id, encodings }],
    });
    const declaration = normalizePlotDeclarations(
      {
        declarations: [
          { kind: 'facet', props: facet, path: [0] },
          { kind: 'point-mark', props: { facetId: facet.id, encodings }, path: [1] },
        ],
        runtimeSources: [],
      },
      { data: { reference: 'sales' }, mode: 'plot-root' },
    );

    expect(declaration.fragment.composition).toEqual(plain.composition);
    expect(plain.scales).toEqual([]);
    expect(declaration.fragment.scales).toEqual([]);
    const data = { sales: xValues.map((x, y) => ({ channel: 'store', region: 'north', x, y })) };
    const svg = renderPlot(plain, data, { layout: { width: 480, height: 300 } });
    expect(svg.match(/<ellipse\b/g)).toHaveLength(2);
    expect(renderPlot({ ...plain, ...declaration.fragment }, data, { layout: { width: 480, height: 300 } })).toEqual(
      svg,
    );
  });

  it('重复展开 nested scaffold input 时保持输入不变且输出稳定', () => {
    const input = {
      data: { reference: 'ops' },
      scales: [],
      scaffolds: [
        {
          id: 'ops',
          sharedRoles: ['x' as const],
          coordinate: { type: 'cartesian2D' as const },
          tracks: [
            { id: 'incidents', band: { role: 'y' as const, start: 0, end: 0.42 } },
            { id: 'load', band: { role: 'y' as const, start: 0.58, end: 1 } },
          ],
        },
      ],
      marks: [
        {
          type: 'path' as const,
          trackId: 'load',
          encodings: { position: { x: { field: 'week' }, y: { field: 'load' } } },
        },
      ],
      guides: [{ type: 'axis' as const, scaffoldId: 'ops', dimension: 'x' as const }],
    };
    const snapshot = structuredClone(input);

    const first = normalizePlot(input);
    const second = normalizePlot(input);

    expect(first).toEqual(second);
    expect(first.composition?.arrangements?.[0]).toMatchObject({ kind: 'tracks', id: 'ops' });
    expect(input).toEqual(snapshot);
  });

  it('拒绝显式 composition 与 topology sugar 混用', () => {
    expect(() =>
      normalizePlot({
        data: { reference: 'sales' },
        scales: [],
        composition: {
          defaultView: 'main',
          views: [{ id: 'main', coordinate: { type: 'cartesian2D', x: 'x', y: 'y' } }],
        },
        facets: [{ id: 'sales', row: 'region' }],
        marks: [
          {
            type: 'point',
            facetId: 'sales',
            encodings: { position: { x: { field: 'month' }, y: { field: 'revenue' } } },
          },
        ],
      }),
    ).toThrow(/plot authoring:.*composition.*facet.*scaffold/i);
  });
});
