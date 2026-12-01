import type { IRPlot } from '@retikz/plot';
import { createPlotCompositeDefinitions, PlotSchema } from '@retikz/plot';
import { normalizePlot } from '@retikz/plot-vanilla';
import { describe, expect, it } from 'vitest';

import { buildPlotIR } from '../../../src/adapter';
import { PlotFacet, PlotScaffold, PlotTrack } from '../../../src/components/composition';
import { PlotAxis } from '../../../src/components/guides';
import { IntervalMark, PathMark, PointMark } from '../../../src/components/marks';
import { PlotScale } from '../../../src/components/scales';
import { compileTestResult } from '../../helpers/compilation';

const compilePlot = (spec: IRPlot, datasets: Parameters<typeof createPlotCompositeDefinitions>[0]) =>
  compileTestResult(
    { version: 1, type: 'scene', children: [spec] },
    { composites: createPlotCompositeDefinitions(datasets) },
  );

describe('React 与 framework-neutral authoring parity', () => {
  it('图元目标端点在 React 与 Vanilla 中等价并完成 Core 编译', () => {
    const position = { x: { field: 'x' }, y: { field: 'y' } };
    const endpoints = {
      from: { mark: 'nodes', key: { field: 'source' } },
      to: { mark: 'nodes', key: { field: 'target' } },
    };
    const react = buildPlotIR(
      <>
        <PointMark id="nodes" encodings={{ position, anchorId: 'id' }} />
        <PathMark encodings={endpoints} />
      </>,
      'points',
    );
    const plain = normalizePlot({
      data: { reference: 'points' },
      coordinate: { type: 'cartesian2D', x: '__x', y: '__y' },
      scales: [
        { name: '__x', type: 'linear' },
        { name: '__y', type: 'linear' },
      ],
      marks: [
        { type: 'point', id: 'nodes', encodings: { position, anchorId: 'id' } },
        { type: 'path', encodings: endpoints },
      ],
    });
    expect(react).toEqual(plain);
    const datasets = {
      points: [
        { id: 'a', x: 1, y: 2, source: 'a', target: 'b' },
        { id: 'b', x: 4, y: 5, source: 'b', target: 'a' },
      ],
    };
    expect(compilePlot(react, datasets).scene).toEqual(compilePlot(plain, datasets).scene);
  });
  it('点方向与旋转偏移在 React 与 Vanilla 入口等价', () => {
    const orientation = { kind: 'coordinate', role: 'x', align: 'normal' } as const;
    const react = buildPlotIR(
      <PointMark
        encodings={{ position: { x: { field: 'x' }, y: { field: 'y' } } }}
        properties={{ orientation, rotate: 15 }}
      />,
      'points',
    );
    const plain = normalizePlot({
      data: { reference: 'points' },
      scales: [
        { type: 'linear', name: '__x' },
        { type: 'linear', name: '__y' },
      ],
      coordinate: { type: 'cartesian2D', x: '__x', y: '__y' },
      marks: [
        {
          type: 'point',
          encodings: { position: { x: { field: 'x' }, y: { field: 'y' } } },
          properties: { orientation, rotate: 15 },
        },
      ],
    });
    expect(react).toEqual(plain);
    expect(react.marks[0]).toMatchObject({ properties: { orientation } });
  });
  it('Point placement 产出完全一致的 IRPlot', () => {
    const placement = {
      adjustments: [
        { kind: 'jitter' as const, params: { role: 'x', span: { kind: 'ratio' as const, value: 0.6 }, seed: 7 } },
      ],
    };
    const react = buildPlotIR(
      <PointMark
        encodings={{ position: { x: { field: 'category' }, y: { field: 'value' } } }}
        properties={{ placement }}
      />,
      'points',
    );
    const plain = normalizePlot({
      data: { reference: 'points' },
      scales: [
        { type: 'linear', name: '__x' },
        { type: 'linear', name: '__y' },
      ],
      coordinate: { type: 'cartesian2D', x: '__x', y: '__y' },
      marks: [
        {
          type: 'point',
          properties: { placement },
          encodings: { position: { x: { field: 'category' }, y: { field: 'value' } } },
        },
      ],
    });

    expect(react).toEqual(plain);
  });

  it('单 facet 产出完全一致的 IRPlot', () => {
    const react = buildPlotIR(
      <>
        <PlotFacet id="sales" row="channel" column="region" />
        <PathMark
          facetId="sales"
          encodings={{ order: 'month', position: { x: { field: 'month' }, y: { field: 'revenue' } } }}
        />
        <PlotAxis facetId="sales" dimension="y" grid />
      </>,
      'sales',
    );
    const plain = normalizePlot({
      data: { reference: 'sales' },
      scales: [
        { type: 'linear', name: '__x' },
        { type: 'linear', name: '__y' },
      ],
      coordinate: { type: 'cartesian2D', x: '__x', y: '__y' },
      facets: [{ id: 'sales', row: 'channel', column: 'region' }],
      marks: [
        {
          type: 'path',
          facetId: 'sales',
          encodings: { order: 'month', position: { x: { field: 'month' }, y: { field: 'revenue' } } },
        },
      ],
      guides: [{ type: 'axis', facetId: 'sales', dimension: 'y', grid: true }],
    });

    expect(react).toEqual(plain);
  });

  it('单 scaffold 产出完全一致的 IRPlot', () => {
    const react = buildPlotIR(
      <>
        <PlotScaffold id="ops" sharedRoles={['x']}>
          <PlotTrack id="incidents" band={{ role: 'y', start: 0, end: 0.42 }} />
          <PlotTrack id="load" band={{ role: 'y', start: 0.58, end: 1 }} />
        </PlotScaffold>
        <PathMark
          trackId="incidents"
          encodings={{ order: 'week', position: { x: { field: 'week' }, y: { field: 'incidents' } } }}
        />
        <PathMark
          trackId="load"
          encodings={{ order: 'week', position: { x: { field: 'week' }, y: { field: 'load' } } }}
        />
        <PlotAxis scaffoldId="ops" dimension="x" grid />
      </>,
      'ops',
    );
    const plain = normalizePlot({
      data: { reference: 'ops' },
      scales: [
        { type: 'linear', name: '__x' },
        { type: 'linear', name: '__y' },
      ],
      coordinate: { type: 'cartesian2D', x: '__x', y: '__y' },
      scaffolds: [
        {
          id: 'ops',
          sharedRoles: ['x'],
          tracks: [
            { id: 'incidents', band: { role: 'y', start: 0, end: 0.42 } },
            { id: 'load', band: { role: 'y', start: 0.58, end: 1 } },
          ],
        },
      ],
      marks: [
        {
          type: 'path',
          trackId: 'incidents',
          encodings: { order: 'week', position: { x: { field: 'week' }, y: { field: 'incidents' } } },
        },
        {
          type: 'path',
          trackId: 'load',
          encodings: { order: 'week', position: { x: { field: 'week' }, y: { field: 'load' } } },
        },
      ],
      guides: [{ type: 'axis', scaffoldId: 'ops', dimension: 'x', grid: true }],
    });

    expect(react).toEqual(plain);
  });

  it('facet 在 model 驱动推断时不把分类位置字段固定为 linear scale', () => {
    const spec = buildPlotIR(
      <>
        <PlotFacet id="sales" column="region" />
        <PointMark facetId="sales" encodings={{ position: { x: { field: 'month' }, y: { field: 'revenue' } } }} />
      </>,
      'sales',
      {
        model: [
          { name: 'region', type: 'categorical' },
          { name: 'month', type: 'categorical' },
          { name: 'revenue', type: 'continuous' },
        ],
      },
    );

    expect(spec.scales).toEqual([]);
    expect(spec.composition?.views).toEqual([{ id: 'salesPanel', coordinate: { type: 'cartesian2D' } }]);
    expect(() => compilePlot(spec, { sales: [{ region: 'north', month: 'Jan', revenue: 10 }] })).not.toThrow();
  });

  it('facet 在 model 驱动推断时保留显式位置 scale', () => {
    const spec = buildPlotIR(
      <>
        <PlotFacet id="sales" column="region" />
        <PlotScale dimension="x" type="time" />
        <PointMark facetId="sales" encodings={{ position: { x: { field: 'month' }, y: { field: 'revenue' } } }} />
      </>,
      'sales',
      {
        model: [
          { name: 'region', type: 'categorical' },
          { name: 'month', type: 'temporal' },
          { name: 'revenue', type: 'continuous' },
        ],
      },
    );

    expect(spec.scales).toEqual([{ type: 'time', name: '__x' }]);
    expect(spec.composition?.views).toEqual([{ id: 'salesPanel', coordinate: { type: 'cartesian2D', x: '__x' } }]);
    expect(() =>
      compilePlot(spec, {
        sales: [
          { region: 'north', month: '2026-01-01', revenue: 10 },
          { region: 'north', month: '2026-02-01', revenue: 12 },
        ],
      }),
    ).not.toThrow();
  });

  it('scaffold 在延迟推断时不把分类位置字段固定为 linear scale', () => {
    const spec = buildPlotIR(
      <>
        <PlotScaffold id="ops" sharedRoles={['x']}>
          <PlotTrack id="incidents" band={{ role: 'y', start: 0, end: 0.42 }} />
          <PlotTrack id="load" band={{ role: 'y', start: 0.58, end: 1 }} />
        </PlotScaffold>
        <PointMark trackId="incidents" encodings={{ position: { x: { field: 'week' }, y: { field: 'incidents' } } }} />
        <PointMark trackId="load" encodings={{ position: { x: { field: 'week' }, y: { field: 'load' } } }} />
      </>,
      'ops',
      { deferPositionScaleInference: true },
    );

    expect(spec.scales).toEqual([]);
    expect(spec.composition?.arrangements?.[0]).toMatchObject({
      kind: 'tracks',
      coordinate: { type: 'cartesian2D' },
    });
    expect(() => compilePlot(spec, { ops: [{ week: 'W1', incidents: 2, load: 0.5 }] })).not.toThrow();
  });

  it('scaffold viewIdTemplate 在 React 与 plain authoring 中派生相同 scope', () => {
    const react = buildPlotIR(
      <>
        <PlotScaffold id="ops" sharedRoles={['x']} viewIdTemplate="{arrangement}.panel.{track}">
          <PlotTrack id="load" band={{ role: 'y', start: 0, end: 0.42 }} />
          <PlotTrack id="incidents" view="manual.incidents" band={{ role: 'y', start: 0.58, end: 1 }} />
        </PlotScaffold>
        <PathMark
          trackId="load"
          encodings={{ order: 'week', position: { x: { field: 'week' }, y: { field: 'load' } } }}
        />
        <PlotAxis trackId="incidents" dimension="y" />
        <PlotAxis scaffoldId="ops" dimension="x" />
      </>,
      'ops',
    );
    const plain = normalizePlot({
      data: { reference: 'ops' },
      scales: [
        { type: 'linear', name: '__x' },
        { type: 'linear', name: '__y' },
      ],
      coordinate: { type: 'cartesian2D', x: '__x', y: '__y' },
      scaffolds: [
        {
          id: 'ops',
          sharedRoles: ['x'],
          viewIdTemplate: '{arrangement}.panel.{track}',
          tracks: [
            { id: 'load', band: { role: 'y', start: 0, end: 0.42 } },
            { id: 'incidents', view: 'manual.incidents', band: { role: 'y', start: 0.58, end: 1 } },
          ],
        },
      ],
      marks: [
        {
          type: 'path',
          trackId: 'load',
          encodings: { order: 'week', position: { x: { field: 'week' }, y: { field: 'load' } } },
        },
      ],
      guides: [
        { type: 'axis', trackId: 'incidents', dimension: 'y' },
        { type: 'axis', scaffoldId: 'ops', dimension: 'x' },
      ],
    });

    expect(react).toEqual(plain);
  });

  it('多轴绑定产出完全一致的 IRPlot', () => {
    const react = buildPlotIR(
      <>
        <PlotAxis dimension="x" />
        <PlotAxis id="temperature" dimension="y" />
        <PlotAxis id="rainfall" dimension="y" grid />
        <PathMark
          yAxisId="temperature"
          encodings={{ position: { x: { field: 'day' }, y: { field: 'temperature' } } }}
        />
        <PointMark yAxisId="rainfall" encodings={{ position: { x: { field: 'day' }, y: { field: 'rainfall' } } }} />
      </>,
      'weather',
    );
    const plain = normalizePlot({
      data: { reference: 'weather' },
      scales: [
        { type: 'linear', name: '__x' },
        { type: 'linear', name: '__y' },
      ],
      coordinate: { type: 'cartesian2D', x: '__x', y: '__y' },
      marks: [
        {
          type: 'path',
          yAxisId: 'temperature',
          encodings: { position: { x: { field: 'day' }, y: { field: 'temperature' } } },
        },
        {
          type: 'point',
          yAxisId: 'rainfall',
          encodings: { position: { x: { field: 'day' }, y: { field: 'rainfall' } } },
        },
      ],
      guides: [
        { type: 'axis', dimension: 'x' },
        { type: 'axis', id: 'temperature', dimension: 'y' },
        { type: 'axis', id: 'rainfall', dimension: 'y', grid: true },
      ],
    });

    expect(react).toEqual(plain);
  });

  it('显式 composition 的 scale binding 产出完全一致', () => {
    const composition = {
      defaultView: 'temp',
      views: [
        { id: 'temp', coordinate: { type: 'cartesian2D' as const } },
        {
          id: 'rain',
          coordinate: { type: 'cartesian2D' as const },
          placement: { kind: 'overlay' as const, target: 'temp' },
        },
      ],
    };
    const react = buildPlotIR(
      <>
        <PlotScale dimension="x" type="linear" />
        <PlotScale dimension="y" type="linear" />
        <PointMark encodings={{ position: { x: { field: 'day' }, y: { field: 'temperature' } } }} />
      </>,
      'weather',
      { composition },
    );
    const plain = normalizePlot({
      data: { reference: 'weather' },
      scales: [
        { type: 'linear', name: '__x' },
        { type: 'linear', name: '__y' },
      ],
      coordinate: { type: 'cartesian2D', x: '__x', y: '__y' },
      composition,
      marks: [{ type: 'point', encodings: { position: { x: { field: 'day' }, y: { field: 'temperature' } } } }],
    });

    expect(react).toEqual(plain);
  });

  it('冲突输入共享 plot authoring 核心错误语义', () => {
    const plain = () =>
      normalizePlot({
        data: { reference: 'sales' },
        scales: [],
        facets: [{ id: 'sales', row: 'region' }],
        marks: [
          {
            type: 'point',
            facetId: 'sales',
            yAxisId: 'right',
            encodings: { position: { x: { field: 'month' }, y: { field: 'revenue' } } },
          },
        ],
        guides: [{ type: 'axis', id: 'right', dimension: 'y' }],
      });
    const react = () =>
      buildPlotIR(
        <>
          <PlotFacet id="sales" row="region" />
          <PlotAxis id="right" dimension="y" />
          <PointMark
            facetId="sales"
            yAxisId="right"
            encodings={{ position: { x: { field: 'month' }, y: { field: 'revenue' } } }}
          />
        </>,
        'sales',
      );

    expect(plain).toThrow(/plot authoring:.*multiple binding props/i);
    expect(react).toThrow(/plot authoring:.*multiple binding props/i);
  });
});

it('三种图元在 React、Vanilla 与 JSON 入口保留同一份 Core 样式', () => {
  const properties = {
    fill: 0,
    stroke: 0.4,
    opacity: 0.6,
    dashOffset: -2,
    lineCap: 'round',
    lineJoin: 'bevel',
  } as const;
  const intervalProperties = { ...properties, bounds: { x: { kind: 'band' }, y: { kind: 'span' } } } as const;
  const encodings = {
    position: { x: { field: 'x' }, y: { field: 'y' } },
    dashOffset: 'offset',
    lineCap: 'cap',
    lineJoin: 'join',
  };
  const react = buildPlotIR(
    <>
      <PointMark properties={properties} encodings={encodings} />
      <PathMark properties={properties} encodings={encodings} />
      <IntervalMark properties={intervalProperties} encodings={encodings} />
    </>,
    'rows',
  );
  const plain = normalizePlot({
    data: { reference: 'rows' },
    scales: [
      { type: 'band', name: '__x' },
      { type: 'linear', name: '__y' },
    ],
    coordinate: { type: 'cartesian2D', x: '__x', y: '__y' },
    marks: [
      { type: 'point', properties, encodings },
      { type: 'path', properties, encodings },
      { type: 'interval', properties: intervalProperties, encodings },
    ],
  });
  expect(react).toEqual(plain);
  expect(react.marks).toEqual(
    expect.arrayContaining(
      ['point', 'path', 'interval'].map(type =>
        expect.objectContaining({ type, properties: expect.objectContaining(properties), encodings }),
      ),
    ),
  );
  expect(PlotSchema.parse(JSON.parse(JSON.stringify(react)))).toEqual(PlotSchema.parse(plain));
});
