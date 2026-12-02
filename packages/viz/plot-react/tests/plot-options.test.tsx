import type { ExternalDatasets } from '@retikz/data';
import type { IRPlot } from '@retikz/plot';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { IntervalMark, Plot, PointMark } from '../src';

// @vitest-environment jsdom
import { renderMountedSvg } from './helpers/mounted-svg';

/**
 * <Plot> option 转发契约：必须把 provenance / datumProvenance / datumIdField
 *   转发到 createPlotCompositeDefinitions（当前 Plot.tsx 只转发 width/height/fontSize/margin，会静默丢弃）。
 *
 * 结构性断言：开 provenance + root id 时，下沉会合成 '<plotId>.mark.0' 的 scope id，
 *   compile / SVG 渲染会把它 emit 成 data-retikz-id="sales.mark.0"。该属性只在 option
 *   真正到达 createPlotCompositeDefinitions 时才出现 → 作转发是否生效的可观测代理
 */

const spec: IRPlot = {
  namespace: 'plot',
  type: 'plot',
  id: 'sales',
  data: { reference: 'sales' },
  scales: [
    { type: 'band', name: 'x' },
    { type: 'linear', name: 'y' },
  ],
  coordinate: { type: 'cartesian2D', x: 'x', y: 'y' },
  marks: [{ type: 'interval', encodings: { position: { x: { field: 'month' }, y: { field: 'revenue' } } } }],
};

const data: ExternalDatasets = {
  sales: [
    { month: 0, revenue: 10, q: 'Q1' },
    { month: 1, revenue: 14, q: 'Q2' },
    { month: 2, revenue: 9, q: 'Q3' },
  ],
};

describe('<Plot> createPlotCompositeDefinitions option 转发', () => {
  it('声明入口只读取绑定字段并把命名锚点生成器交给 Plot', () => {
    const metadata: { parent?: unknown } = {};
    metadata.parent = metadata;
    const generated: Array<string> = [];
    renderToStaticMarkup(
      <Plot
        rows={[{ x: 1, y: 2, metadata }]}
        anchorIdGenerators={{
          identity: () => {
            generated.push('anchor');
            return 'anchor';
          },
        }}
      >
        <PointMark
          id="nodes"
          properties={{ anchorId: { generator: 'identity' } }}
          encodings={{ position: { x: { field: 'x' }, y: { field: 'y' } } }}
        />
      </Plot>,
    );
    expect(generated).toEqual(['anchor']);
  });
  it('根属性传递分组策略并保持同步作用域检查', () => {
    const transformed: IRPlot = {
      ...spec,
      marks: spec.marks.map(mark => ({
        ...mark,
        transforms: [{ operation: { kind: 'sort', params: { field: 'revenue' } } }],
      })),
    };
    const expected = renderToStaticMarkup(<Plot spec={transformed} datasets={data} />);
    const actual = renderToStaticMarkup(
      <Plot
        spec={transformed}
        datasets={data}
        dataExecution={{ root: { mode: 'external', external: 'unused' }, marks: { mode: 'builtin' } }}
      />,
    );
    expect(actual).toBe(expected);
    expect(() =>
      renderToStaticMarkup(
        <Plot
          spec={transformed}
          datasets={data}
          dataExecution={{ root: { mode: 'builtin' }, marks: { mode: 'external', external: 'missing' } }}
        />,
      ),
    ).toThrow(/async preparation/);
  });
  it('React 选项将 provenance 传递至 createPlotCompositeDefinitions', () => {
    // provenance:true + root id → 合成 scope id 'sales.mark.0' → SVG data-retikz-id
    const svg = renderMountedSvg(<Plot spec={spec} datasets={data} width={480} height={300} provenance />);

    expect(svg).toContain('data-retikz-id="sales.mark.0"');
  });

  it('没有合成 ID 的来源追溯', () => {
    // 不传 provenance（默认关）→ 不合成内部 id → SVG 无 'sales.mark.0'
    const svg = renderMountedSvg(<Plot spec={spec} datasets={data} width={480} height={300} />);

    expect(svg).not.toContain('data-retikz-id="sales.mark.0"');
  });

  it('将 datumIdField 传递至 createPlotCompositeDefinitions', () => {
    // provenance + datumProvenance + datumIdField:'q' → datum Node.id 'sales.datum.Q1' → SVG data-retikz-id
    const svg = renderMountedSvg(
      <Plot spec={spec} datasets={data} width={480} height={300} provenance datumProvenance datumIdField="q" />,
    );

    expect(svg).toContain('data-retikz-id="sales.datum.Q1"');
  });
});

describe('<Plot dataTransforms> 快捷数据变换直传', () => {
  const orders = [
    { region: 'N', revenue: 3 },
    { region: 'N', revenue: 5 },
    { region: 'S', revenue: 2 },
  ];

  it('data_transforms_reach_pipeline — summarize 折叠行数', () => {
    // dataTransforms 直传 summarize：3 笔明细 → 2 组（N/S）→ 恰 2 根柱（interval 渲染为 <rect>）
    const svg = renderMountedSvg(
      <Plot
        rows={orders}
        width={480}
        height={300}
        dataTransforms={[
          {
            operation: {
              kind: 'summarize',
              params: {
                groupBy: ['region'],
                metrics: [{ kind: 'sum', field: 'revenue', as: 'total' }],
              },
            },
          },
        ]}
      >
        <IntervalMark encodings={{ position: { x: { field: 'region' }, y: { field: 'total' } } }} />
      </Plot>,
    );

    expect((svg.match(/<rect/g) ?? []).length).toBe(2);
  });

  it('数据转换由转换子项组成', () => {
    // dataTransforms（直传）拼在 <PlotTransform> 子组件之前；与子组件混用同一管线（此处仅直传一条 summarize）
    const svg = renderMountedSvg(
      <Plot
        rows={orders}
        width={480}
        height={300}
        dataTransforms={[
          { operation: { kind: 'summarize', params: { groupBy: ['region'], metrics: [{ kind: 'count', as: 'n' }] } } },
        ]}
      >
        <IntervalMark encodings={{ position: { x: { field: 'region' }, y: { field: 'n' } } }} />
      </Plot>,
    );

    // count：N=2、S=1 → 仍 2 组 2 柱
    expect((svg.match(/<rect/g) ?? []).length).toBe(2);
  });
});
