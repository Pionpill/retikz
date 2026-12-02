import type { ExternalDatasets, ExternalRow, IRDataModel } from '@retikz/data';
import type { IRPlot, PlotLineageRun } from '@retikz/plot';
import { definePositionAdjustment, createPlotCompositeDefinitions } from '@retikz/plot';
import { Layout } from '@retikz/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { literal, number, strictObject } from 'zod';

import * as plotReact from '../src';
import {
  IntervalMark,
  PathMark,
  Plot,
  PlotAxis,
  PointMark,
  resolvePlotAuthoring,
  compilePlotLineageFromProps,
  RetikzPlotReactErrorCode,
} from '../src';

// @vitest-environment jsdom
import { renderMountedSvg } from './helpers/mounted-svg';

type InputEmbeddablePlotComponent = {
  createInputEmbedProps: (props: Readonly<Record<string, unknown>>) => { spec: IRPlot };
};

const spec: IRPlot = {
  namespace: 'plot',
  type: 'plot',
  data: { reference: 'sales' },
  scales: [
    { type: 'linear', name: 'x' },
    { type: 'linear', name: 'y' },
  ],
  coordinate: { type: 'cartesian2D', x: 'x', y: 'y' },
  marks: [
    { type: 'path', encodings: { order: 'month', position: { x: { field: 'month' }, y: { field: 'revenue' } } } },
    { type: 'point', encodings: { position: { x: { field: 'month' }, y: { field: 'revenue' } } } },
  ],
};

const data: ExternalDatasets = {
  sales: [
    { month: 0, revenue: 10 },
    { month: 1, revenue: 14 },
    { month: 2, revenue: 9 },
  ],
};

const ScreenShiftSchema = strictObject({ kind: literal('react-screen-shift'), dx: number() });

type ScreenShift = { kind: 'react-screen-shift'; dx: number };

const screenShift = definePositionAdjustment<ScreenShift>({
  space: 'screen',
  schema: ScreenShiftSchema,
  initialize: (operation, context) =>
    context.targets.map(target => ({
      key: target.key,
      position: target.position === null ? null : [target.position[0] + operation.dx, target.position[1]],
    })),
});

const defaultPlot = {
  plotArea: { fill: '#123456' },
} satisfies NonNullable<IRPlot['defaultPlot']>;

const revenue = [
  { quarter: 'Q1', value: 18 },
  { quarter: 'Q2', value: 24 },
  { quarter: 'Q3', value: 15 },
  { quarter: 'Q4', value: 30 },
];

/** 抽出 SVG 里所有点 glyph（circle 节点渲染为 ellipse）的 cx,cy 与 path 的 d（与资源 id 无关，作几何等价比较） */
const geometry = (svg: string) => {
  const glyphs = (svg.match(/<ellipse[^>]*>/g) ?? [])
    .map(c => {
      const m = /cx="([^"]+)"\s+cy="([^"]+)"/.exec(c);
      return m ? `${m[1]},${m[2]}` : c;
    })
    .sort();
  const paths = (svg.match(/\sd="[^"]+"/g) ?? []).sort();

  return { glyphs, paths };
};

describe('<Plot spec data> 薄包装', () => {
  it.each(['className', 'style', 'renderer', 'themeDefinitions', 'lineage', 'hostLineageMetadata', 'onLineage'])(
    '拒绝 embedded Plot 自有的 standalone prop %s，包括显式 undefined',
    standaloneProp => {
      expect(() =>
        (Plot as unknown as InputEmbeddablePlotComponent).createInputEmbedProps({
          spec,
          data,
          [standaloneProp]: undefined,
        }),
      ).toThrowError(
        expect.objectContaining({
          name: 'RetikzPlotReactError',
          code: RetikzPlotReactErrorCode.Default,
          message: expect.stringMatching(/embedded Plot.*standalone.*outer.*Layout/i),
        }),
      );
    },
  );

  it('用一个 SVG host 渲染 standalone/anonymous embedded Plot，并继承外层 Theme mode', () => {
    const standalone = renderMountedSvg(
      <Plot spec={spec} datasets={data} className="plot-host" style={{ maxWidth: 480 }} themeDefinitions={[]} />,
    );
    const embedded = renderMountedSvg(
      <Layout theme={{ mode: 'dark' }}>
        <Plot spec={spec} datasets={data} />
      </Layout>,
    );

    expect(standalone.match(/<svg/g)).toHaveLength(1);
    expect(standalone).toContain('class="plot-host"');
    expect(embedded.match(/<svg/g)).toHaveLength(1);
    expect(embedded).toContain('hsl(210, 50%, 60%)');
    expect(embedded).not.toContain('hsl(210, 38%, 48%)');
  });

  it('嵌入 Plot 向 Vanilla adapter 交付显式 direct IR source', () => {
    const input = (Plot as unknown as InputEmbeddablePlotComponent).createInputEmbedProps({ spec, data });

    expect(input.spec).toBe(spec);
    expect(input.spec).toMatchObject({ namespace: 'plot', type: 'plot' });
  });

  it('resolvePlotAuthoring 保留无覆盖 spec 的 IR 身份且不返回 Input', () => {
    const runtime = resolvePlotAuthoring({ spec, datasets: data });

    expect(runtime.spec).toBe(spec);
    expect('input' in runtime).toBe(false);
  });

  it('resolvePlotAuthoring 保留 DSL mark 的 runtime label sidecar 并保持 Plot IR 可序列化', () => {
    const pointResolveLabel = (row: ExternalRow): string => String(row.label);
    const intervalResolveLabel = (row: ExternalRow): string => String(row.label);
    const runtime = resolvePlotAuthoring({
      rows: [{ month: 'Jan', revenue: 10, label: 'January' }],
      children: (
        <>
          <PointMark
            id="points"
            resolveLabel={pointResolveLabel}
            encodings={{ position: { x: { field: 'month' }, y: { field: 'revenue' } } }}
          />
          <IntervalMark
            id="bars"
            resolveLabel={intervalResolveLabel}
            encodings={{ position: { x: { field: 'month' }, y: { field: 'revenue' } } }}
          />
        </>
      ),
    });

    expect(runtime.lowerOptions.resolveLabel?.points).toBe(pointResolveLabel);
    expect(runtime.lowerOptions.resolveLabel?.bars).toBe(intervalResolveLabel);

    const serialized = JSON.stringify(runtime.spec);

    expect(serialized).not.toContain('resolveLabel');
    expect(serialized).not.toContain('function');
    expect(serialized).toContain('"marks"');
  });

  it('不再公开 Plot presentation label authoring', () => {
    expect('TitleLabel' in plotReact).toBe(false);
    expect('CaptionLabel' in plotReact).toBe(false);
    expect('FieldName' in plotReact).toBe(false);
    expect('ExtensionChannelProp' in plotReact).toBe(false);
    expect('ScaleDimension' in plotReact).toBe(false);
    expect('PositionScaleType' in plotReact).toBe(false);
    expect('FacetDimensionInput' in plotReact).toBe(false);
  });

  it('渲染出含 path（折线）与 circle（散点）的 SVG', () => {
    const svg = renderMountedSvg(<Plot spec={spec} datasets={data} width={480} height={300} />);

    expect(svg).toContain('<svg');
    expect(svg).toContain('<path');
    expect(svg).toContain('<ellipse');
  });

  it('省略 width/height 时仍渲染（Layout 自动布局）', () => {
    const svg = renderMountedSvg(<Plot spec={spec} datasets={data} />);

    expect(svg).toContain('<svg');
    expect(svg).toContain('<ellipse');
  });

  it('绘图区尺寸不压缩最终内容边界，standalone 默认原尺寸显示', () => {
    const svg = renderMountedSvg(<Plot spec={spec} datasets={data} width={480} height={300} />);
    const root = svg.match(/^<svg\b[^>]*>/)?.[0] ?? '';
    const bounds = root
      .match(/viewBox="([^"]+)"/)?.[1]
      .split(' ')
      .map(Number);

    expect(bounds).toBeDefined();
    expect(Number(root.match(/\swidth="([^"]+)"/)?.[1])).toBe(bounds?.[2]);
    expect(Number(root.match(/\sheight="([^"]+)"/)?.[1])).toBe(bounds?.[3]);
  });

  it('standalone Plot 的 local defaults override 生效', () => {
    const svg = renderMountedSvg(
      <Plot spec={spec} datasets={data} defaultPlot={defaultPlot} width={480} height={300} />,
    );

    expect(svg).toContain('fill="#123456"');
  });

  it('spec 与 DSL 入口都透传 PlotAxis defaults rules', () => {
    const plotRules: NonNullable<IRPlot['plotRules']> = [
      {
        select: { dimension: 'x' },
        axis: { grid: { stroke: '#ff00ff', includeDomain: true } },
      },
    ];
    const specSvg = renderMountedSvg(
      <Plot
        spec={{ ...spec, guides: [{ type: 'axis', dimension: 'x' }] }}
        datasets={data}
        plotRules={plotRules}
        width={480}
        height={300}
      />,
    );
    const dslSvg = renderMountedSvg(
      <Plot rows={revenue} plotRules={plotRules} width={480} height={300}>
        <PointMark encodings={{ position: { x: { field: 'quarter' }, y: { field: 'value' } } }} />
        <PlotAxis dimension="x" />
      </Plot>,
    );

    expect(specSvg).toContain('stroke="#ff00ff"');
    expect(dslSvg).toContain('stroke="#ff00ff"');
  });

  it('embedded Plot 的 local defaults override 只作用于该 Plot', () => {
    const svg = renderMountedSvg(
      <Layout width={960} height={300}>
        <Plot spec={spec} datasets={data} defaultPlot={defaultPlot} width={480} height={300} />
        <Plot position={[480, 0]} spec={spec} datasets={data} width={480} height={300} />
      </Layout>,
    );

    expect(svg.match(/fill="#123456"/g)).toHaveLength(1);
  });

  it('data 缺 spec 引用的数据集 → 渲染期抛错', () => {
    expect(() => renderToStaticMarkup(<Plot spec={spec} datasets={{}} width={480} height={300} />)).toThrow();
  });

  it('几何与手写 <Layout ir composites> 一致（证明薄包装不引入额外语义）', () => {
    const viaPlot = renderMountedSvg(<Plot spec={spec} datasets={data} width={480} height={300} />);
    const viaLayout = renderMountedSvg(
      <Layout
        ir={{ version: 1, type: 'scene', children: [spec] }}
        compile={{ composites: createPlotCompositeDefinitions(data, { layout: { width: 480, height: 300 } }) }}
        width={480}
        height={300}
      />,
    );

    expect(geometry(viaPlot)).toEqual(geometry(viaLayout));
  });

  it('把 positionAdjustmentDefinitions 传到 lowering 并保持客户端几何与直接 Plot lowering 等价', () => {
    const placementSpec: IRPlot = {
      ...spec,
      marks: [
        {
          type: 'point',
          encodings: { position: { x: { field: 'month' }, y: { field: 'revenue' } } },
          properties: { placement: { adjustments: [{ kind: 'react-screen-shift', dx: 8 }] } },
        },
      ],
    };
    const lowerOptions = {
      layout: { width: 480, height: 300 },
      definitions: { positionAdjustments: [screenShift] },
    };
    const viaPlot = renderMountedSvg(
      <Plot
        spec={placementSpec}
        datasets={data}
        width={480}
        height={300}
        definitions={{ positionAdjustments: [screenShift] }}
      />,
    );
    const viaLayout = renderMountedSvg(
      <Layout
        ir={{ version: 1, type: 'scene', children: [placementSpec] }}
        compile={{ composites: createPlotCompositeDefinitions(data, lowerOptions) }}
        width={480}
        height={300}
      />,
    );

    expect(geometry(viaPlot)).toEqual(geometry(viaLayout));
  });

  it('可以作为可嵌入 Tier 2 子组件放进同一个 <Layout>', () => {
    const svg = renderMountedSvg(
      <Layout width={580} height={260}>
        <Plot position={[0, 20]} id="cartesianPanel" rows={revenue} width={300} height={220}>
          <IntervalMark
            encodings={{ color: 'quarter', position: { x: { field: 'quarter' }, y: { field: 'value' } } }}
          />
          <PlotAxis dimension="x" />
          <PlotAxis dimension="y" grid />
        </Plot>
        <Plot position={[320, 0]} id="polarPanel" rows={revenue} width={260} height={260} coordinate="polar2D">
          <IntervalMark
            encodings={{ color: 'quarter', position: { x: { field: 'quarter' }, y: { field: 'value' } } }}
          />
          <PlotAxis dimension="x" />
          <PlotAxis dimension="y" grid />
        </Plot>
      </Layout>,
    );

    expect(svg).toContain('<svg');
    expect(svg.match(/<svg/g)).toHaveLength(1);
    expect(svg).toContain('<path');
    expect(svg).toContain('<rect');
    expect(svg).toContain('transform="translate(320 0)"');
    expect(svg).toContain('cartesianPanel');
    expect(svg).toContain('polarPanel.plotArea');
  });

  it('单独渲染时也承接面板 transforms', () => {
    const svg = renderMountedSvg(
      <Plot rows={revenue} width={300} height={220} transforms={[{ kind: 'translate', x: 10, y: 20 }]}>
        <IntervalMark encodings={{ color: 'quarter', position: { x: { field: 'quarter' }, y: { field: 'value' } } }} />
        <PlotAxis dimension="x" />
        <PlotAxis dimension="y" grid />
      </Plot>,
    );

    expect(svg).toContain('<svg');
    expect(svg).toContain('transform="translate(10 20)"');
  });

  it('DSL 入口透传 mark transform shortcut 生成的普通 transform', () => {
    const svg = renderMountedSvg(
      <Plot
        rows={[
          { x: 0, value: 2 },
          { x: 1, value: 3 },
        ]}
        width={300}
        height={220}
        markTransformShortcuts={[
          {
            markType: 'point',
            build: () => [{ kind: 'normalize', params: { field: 'value', as: 'share' } }],
          },
        ]}
      >
        <PointMark encodings={{ position: { x: { field: 'x' }, y: { field: 'share' } } }} />
      </Plot>,
    );

    expect(svg).toContain('<svg');
    expect(svg).toContain('<ellipse');
  });

  it('compilePlotLineageFromProps 复用 <Plot> props 并按配置返回运行时图元链路', () => {
    const lineage = compilePlotLineageFromProps(
      {
        spec,
        datasets: data,
        width: 480,
        height: 300,
        lineage: {
          scaleMappings: true,
          layoutContext: true,
          rowValues: { maxRows: 1, fields: ['revenue'] },
          hostMetadata: { query: true },
        },
        hostLineageMetadata: { queryId: 'q-sales', datasetVersion: 'v1' },
      },
      { environment: {} },
    );

    expect(lineage).toMatchObject<Partial<PlotLineageRun>>({
      dataReference: 'sales',
      hostMetadata: { queryId: 'q-sales', datasetVersion: 'v1' },
    });
    expect(lineage?.marks[0]?.encoding).toContainEqual({ channel: 'position.x', field: 'month' });
    expect(lineage?.marks[0]?.rowValues).toEqual([{ revenue: 10 }]);
    expect(lineage?.scales?.map(scale => scale.name)).toEqual(['x', 'y']);
    expect(lineage?.scales?.find(scale => scale.name === 'x')?.channels).toContainEqual({
      markIndex: 0,
      channel: 'position.x',
      field: 'month',
    });
    expect(lineage?.layout).toMatchObject({ coordinateType: 'cartesian2D', hasComposition: false });
  });

  it('lineage=false 时 React 链路解析保持关闭', () => {
    const lineage = compilePlotLineageFromProps(
      { spec, datasets: data, width: 480, height: 300, lineage: false },
      { environment: {} },
    );

    expect(lineage).toBeUndefined();
  });

  it('嵌入态默认使用 id 作为 DSL 数据集引用，显式 dataRef 可共享数据源', () => {
    const svg = renderMountedSvg(
      <Layout width={580} height={260}>
        <Plot position={[0, 20]} id="leftPanel" dataRef="shared" rows={revenue} width={300} height={220}>
          <IntervalMark encodings={{ position: { x: { field: 'quarter' }, y: { field: 'value' } } }} />
          <PlotAxis dimension="x" />
        </Plot>
        <Plot position={[320, 20]} id="rightPanel" dataRef="shared" rows={revenue} width={260} height={220}>
          <PathMark encodings={{ order: 'quarter', position: { x: { field: 'quarter' }, y: { field: 'value' } } }} />
          <PlotAxis dimension="x" />
        </Plot>
      </Layout>,
    );

    expect(svg.match(/<svg/g)).toHaveLength(1);
    expect(svg).toContain('leftPanel.plotArea');
    expect(svg).toContain('rightPanel.plotArea');
  });

  it('同一 Layout 的多个 Plot 按数据集 reference 合并 fieldMap', () => {
    const model: IRDataModel = [
      { name: 'month', type: 'categorical' },
      { name: 'revenue', type: 'continuous' },
    ];
    const mappedRows = [
      { period: 'Jan', amount: 10 },
      { period: 'Feb', amount: 20 },
    ];
    const directRows = [
      { month: 'Jan', revenue: 12 },
      { month: 'Feb', revenue: 18 },
    ];

    const svg = renderMountedSvg(
      <Layout width={580} height={260}>
        <Plot
          id="mappedPanel"
          rows={mappedRows}
          model={model}
          fieldMap={{ month: 'period', revenue: 'amount' }}
          width={280}
          height={220}
        >
          <PointMark encodings={{ position: { x: { field: 'month' }, y: { field: 'revenue' } } }} />
        </Plot>
        <Plot position={[300, 0]} id="directPanel" rows={directRows} model={model} width={280} height={220}>
          <PointMark encodings={{ position: { x: { field: 'month' }, y: { field: 'revenue' } } }} />
        </Plot>
      </Layout>,
    );

    expect(svg.match(/<ellipse/g)).toHaveLength(4);
  });
});

it('保持与 Vanilla 等效的标签简写和嵌套样式', async () => {
  const { plot } = await import('@retikz/plot-vanilla');
  const rows = [{ x: 1, y: 2, name: 'A', size: 18 }];
  const encodings = { position: { x: { field: 'x' }, y: { field: 'y' } }, label: ['name', { font: { size: 'size' } }] };
  const properties = { label: ['fallback', 'fixed'] };
  const vanilla = plot({
    data: { reference: 'labels' },
    scales: [
      { type: 'linear', name: 'x' },
      { type: 'linear', name: 'y' },
    ],
    coordinate: { type: 'cartesian2D', x: 'x', y: 'y' },
    marks: [{ type: 'point', encodings, properties }],
  });
  const react = resolvePlotAuthoring({
    rows,
    children: <PointMark encodings={encodings} properties={properties} />,
  });
  expect(react.spec.marks).toEqual(vanilla.marks);
});
