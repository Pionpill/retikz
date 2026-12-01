import type { ExternalDatasets } from '@retikz/data';
import { defineFieldOrder } from '@retikz/data';
import type { IRPlot } from '@retikz/plot';
import { definePositionAdjustment, createPlotCompositeDefinitions } from '@retikz/plot';
import { renderToSvg } from '@retikz/vanilla';
import { describe, expect, it } from 'vitest';
import { literal, number, strictObject } from 'zod';

import {
  boxplotData,
  createBoxplotComposition,
  createDensityAreaSpec,
  createHistogramSpec,
  createPolarPieSpec,
  createPolarPulledSpec,
  createPolarRadialBarSpec,
  createSmoothTrendSpec,
  densityData,
  histogramData,
  polarShareData,
  smoothData,
} from '../../plot/tests/helpers/plot-spec-fixtures';
import { renderPlot } from '../src';
import { compileTestResult } from './helpers/compilation';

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

const ScreenShiftSchema = strictObject({ kind: literal('screen-shift'), dx: number() });

type ScreenShift = { kind: 'screen-shift'; dx: number };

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

type ScenePrimLike = { type: string; id?: string; children?: Array<ScenePrimLike> };

/** 收集 Canvas / SVG 共用 Scene 中的语义分组 id */
const collectSceneGroupIds = (primitives: Array<ScenePrimLike>): Array<string> =>
  primitives.flatMap(primitive => [
    ...(primitive.type === 'group' && primitive.id !== undefined ? [primitive.id] : []),
    ...collectSceneGroupIds(primitive.children ?? []),
  ]);

/** 按稳定 id 查找 Canvas / SVG 共用 Scene 中的语义分组 */
const findSceneGroup = (primitives: Array<ScenePrimLike>, id: string): ScenePrimLike | undefined => {
  for (const primitive of primitives) {
    if (primitive.type === 'group' && primitive.id === id) return primitive;
    const nested = findSceneGroup(primitive.children ?? [], id);
    if (nested !== undefined) return nested;
  }

  return undefined;
};

describe('renderPlot 薄包装（SSR SVG 串）', () => {
  it('同步绘图与 lineage 从同一次字段解析读取数据，保留选择的原始样本', () => {
    const payload = new Date('2026-01-01');
    let calls = 0;
    const result = renderPlot(
      spec,
      { sales: [{ month: 0, revenue: 10, payload }] },
      {
        resolveField: field => {
          calls++;
          return field === 'revenue' ? { type: 'continuous' } : undefined;
        },
        lineage: { rowValues: { fields: ['payload'], maxRows: 1 } },
      },
    );
    expect(result.svg).toContain('<ellipse');
    expect(result.lineage.marks[0]?.rowValues?.[0].payload).toBe(payload);
    expect(calls).toBe(2);
  });

  it('返回含 <svg / <path / <ellipse（散点 glyph）的字符串', () => {
    const svg = renderPlot(spec, data, { layout: { width: 480, height: 300 } });

    expect(typeof svg).toBe('string');
    expect(svg).toContain('<svg');
    expect(svg).toContain('<path');
    expect(svg).toContain('<ellipse');
  });

  it('省略 options 时用默认尺寸仍渲染', () => {
    const svg = renderPlot(spec, data);

    expect(svg).toContain('<ellipse');
  });

  it('Plot local defaults override 生效', () => {
    const svg = renderPlot({ ...spec, defaultPlot }, data, { layout: { width: 480, height: 300 } });

    expect(svg).toContain('fill="#123456"');
  });

  it('data 缺 spec 引用的数据集 → 调用期抛错', () => {
    expect(() => renderPlot(spec, {}, { layout: { width: 480, height: 300 } })).toThrow();
  });

  it('与手写 SceneReconciler + renderToSvg 等价（证明薄包装不引入额外语义）', () => {
    const viaRenderPlot = renderPlot(spec, data, { layout: { width: 360, height: 200 } });
    const scene = compileTestResult(
      { version: 1, type: 'scene', children: [spec] },
      { composites: createPlotCompositeDefinitions(data, { layout: { width: 360, height: 200 } }) },
    ).scene;

    expect(viaRenderPlot).toBe(renderToSvg(scene, { output: { width: 360, height: 200 } }));
  });

  it('把 positionAdjustmentDefinitions 传到 lowering 并保持 SSR 与直接 Plot lowering 等价', () => {
    const placementSpec: IRPlot = {
      ...spec,
      marks: [
        {
          type: 'point',
          encodings: { position: { x: { field: 'month' }, y: { field: 'revenue' } } },
          properties: { placement: { adjustments: [{ kind: 'screen-shift', dx: 9 }] } },
        },
      ],
    };
    const options = { layout: { width: 480, height: 300 }, definitions: { positionAdjustments: [screenShift] } };
    const viaRenderPlot = renderPlot(placementSpec, data, options);
    const scene = compileTestResult(
      { version: 1, type: 'scene', children: [placementSpec] },
      { composites: createPlotCompositeDefinitions(data, options) },
    ).scene;

    expect(viaRenderPlot).toBe(renderToSvg(scene, { output: { width: 480, height: 300 } }));
  });

  it('注入 width/height 到 <svg>（产物有显示尺寸，与 React <Plot> 对齐）', () => {
    const svg = renderPlot(spec, data, { layout: { width: 360, height: 200 } });

    expect(svg).toMatch(/<svg[^>]*\swidth="360"/);
    expect(svg).toMatch(/<svg[^>]*\sheight="200"/);
  });

  it('语义组件先形成共享 Scene group，再映射为带稳定 id 的 SVG g', () => {
    const layeredSpec: IRPlot = {
      namespace: 'plot',
      type: 'plot',
      id: 'audit',
      data: { reference: 'layered' },
      scales: [
        { type: 'linear', name: 'x' },
        { type: 'linear', name: 'y' },
        { type: 'ordinal', name: 'color' },
      ],
      coordinate: { type: 'cartesian2D', x: 'x', y: 'y' },
      marks: [
        {
          type: 'point',
          id: 'points',
          encodings: { color: { field: 'series', scale: 'color' }, position: { x: { field: 'x' }, y: { field: 'y' } } },
        },
      ],
      guides: [
        { type: 'axis', id: 'x-axis', dimension: 'x', grid: true },
        { type: 'legend', channel: 'color' },
      ],
    };
    const datasets = { layered: [{ x: 0, y: 1, series: 'A' }] };
    const scene = compileTestResult(
      { version: 1, type: 'scene', children: [layeredSpec] },
      {
        composites: createPlotCompositeDefinitions(datasets, { layout: { width: 480, height: 300 }, provenance: true }),
      },
    ).scene;
    const semanticIds = ['audit.points', 'audit.x-axis.grid', 'audit.x-axis', 'audit.legend.color'];

    expect(collectSceneGroupIds(scene.primitives as Array<ScenePrimLike>)).toEqual(expect.arrayContaining(semanticIds));

    const svg = renderToSvg(scene, { output: { width: 480, height: 300 } });

    for (const id of semanticIds) {
      expect(svg).toMatch(new RegExp(`<g[^>]*data-retikz-id="${id}"`));
    }
  });

  it('嵌套 translate 的多系列 PathMark 保留 mark / series group，不把 path hoist 到 Scene 根层', () => {
    const seriesSpec: IRPlot = {
      namespace: 'plot',
      type: 'plot',
      id: 'series-demo',
      data: { reference: 'climate' },
      scales: [
        { type: 'linear', name: 'x' },
        { type: 'linear', name: 'y' },
        { type: 'ordinal', name: 'color' },
      ],
      coordinate: { type: 'cartesian2D', x: 'x', y: 'y' },
      marks: [
        {
          type: 'path',
          id: 'lines',
          encodings: {
            series: 'city',
            order: 'month',
            color: { field: 'city', scale: 'color' },
            position: { x: { field: 'month' }, y: { field: 'score' } },
          },
        },
      ],
    };
    const datasets = {
      climate: [
        { month: 0, score: 10, city: 'A' },
        { month: 1, score: 14, city: 'A' },
        { month: 0, score: 12, city: 'B' },
        { month: 1, score: 9, city: 'B' },
      ],
    };
    const scene = compileTestResult(
      {
        version: 1,
        type: 'scene',
        children: [
          {
            type: 'scope',
            transforms: [{ kind: 'translate', x: 0, y: 30 }],
            children: [seriesSpec],
          },
        ],
      },
      {
        composites: createPlotCompositeDefinitions(datasets, { layout: { width: 300, height: 220 }, provenance: true }),
      },
    ).scene;

    expect(scene.primitives.map(primitive => primitive.type)).toEqual(['group']);

    const primitives = scene.primitives as Array<ScenePrimLike>;
    const markGroup = findSceneGroup(primitives, 'series-demo.lines');
    const seriesA = findSceneGroup(primitives, 'series-demo.series.A');
    const seriesB = findSceneGroup(primitives, 'series-demo.series.B');

    expect(markGroup).toBeDefined();
    expect(seriesA?.children?.some(child => child.type === 'path')).toBe(true);
    expect(seriesB?.children?.some(child => child.type === 'path')).toBe(true);

    const svg = renderToSvg(scene, { output: { width: 300, height: 250 } });

    for (const id of ['series-demo.lines', 'series-demo.series.A', 'series-demo.series.B']) {
      expect(svg).toMatch(new RegExp(`<g[^>]*data-retikz-id="${id}"`));
    }
  });

  it('传入 lineage 配置时返回 SVG 与运行时图元链路', () => {
    const result = renderPlot(spec, data, {
      layout: { width: 480, height: 300 },

      lineage: {
        scaleMappings: true,
        layoutContext: true,
        rowValues: { maxRows: 1, fields: ['revenue'] },
        hostMetadata: { query: true },
      },
      hostLineageMetadata: { queryId: 'q-sales', datasetVersion: 'v1' },
    });

    expect(result.svg).toContain('<svg');
    expect(result.lineage.dataReference).toBe('sales');
    expect(result.lineage.hostMetadata).toEqual({ queryId: 'q-sales', datasetVersion: 'v1' });
    expect(result.lineage.marks[0]?.rowValues).toEqual([{ revenue: 10 }]);
    expect(result.lineage.scales?.map(scale => scale.name)).toEqual(['x', 'y']);
    expect(result.lineage.layout).toMatchObject({ coordinateType: 'cartesian2D', hasComposition: false });
  });

  it('lineage=false 时保持原有 SVG 字符串返回值', () => {
    const svg = renderPlot(spec, data, { layout: { width: 480, height: 300 }, lineage: false });

    expect(typeof svg).toBe('string');
    expect(svg).toContain('<svg');
  });

  // 柱状 / 堆叠柱 SSR
  it('柱状 spec 渲出矩形（<rect>）', () => {
    const barSpec: IRPlot = {
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'sales' },
      scales: [
        { type: 'band', name: 'x' },
        { type: 'linear', name: 'y' },
      ],
      coordinate: { type: 'cartesian2D', x: 'x', y: 'y' },
      marks: [{ type: 'interval', encodings: { position: { x: { field: 'month' }, y: { field: 'revenue' } } } }],
    };

    expect(renderPlot(barSpec, data, { layout: { width: 480, height: 300 } })).toMatch(/<rect/);
  });

  it('polar 饼图 spec → SVG 含扇形 path（arc 命令 A/a）', () => {
    const svg = renderPlot(createPolarPieSpec(), polarShareData, { layout: { width: 360, height: 360 } });

    expect(svg).toContain('<svg');
    expect(svg).toContain('<path');

    // 扇形外弧由 SVG arc 命令（A / a）描出，验证极坐标几何确已落地
    expect(svg).toMatch(/d="[^"]*[Aa][^"]*"/);
  });

  it('polar 环图 spec（innerRadius）→ SVG 含 path（透传不崩）', () => {
    expect(
      renderPlot(createPolarPieSpec('share', undefined, 0.5), polarShareData, { layout: { width: 360, height: 360 } }),
    ).toContain('<path');
  });

  it('polar pulled sector spec → SVG 含 path', () => {
    const svg = renderPlot(
      createPolarPulledSpec(),
      { share: polarShareData.share.map((row, index) => ({ ...row, offset: index === 1 ? 16 : 0 })) },
      { layout: { width: 360, height: 360 } },
    );

    expect(svg).toContain('<svg');
    expect(svg).toContain('<path');
  });

  it('polar 径向柱 spec（interval + band 角向）→ SVG 含 path', () => {
    expect(renderPlot(createPolarRadialBarSpec(), polarShareData, { layout: { width: 360, height: 360 } })).toContain(
      '<path',
    );
  });

  // 1D 坐标系 IRPlot → renderPlot 透传（vanilla 直接消费 core IR，与 react 对等）
  const samples: ExternalDatasets = {
    samples: [{ v: 1 }, { v: 5 }, { v: 9 }],
  };

  it('cartesian1D rug spec → SVG 含散点 glyph（<ellipse）', () => {
    const rugSpec: IRPlot = {
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'samples' },
      scales: [{ type: 'linear', name: 'x' }],
      coordinate: { type: 'cartesian1D', x: 'x' },
      marks: [{ type: 'point', encodings: { position: { x: { field: 'v' } } } }],
    };
    const svg = renderPlot(rugSpec, samples, { layout: { width: 480, height: 120 } });

    expect(svg).toContain('<svg');
    expect(svg).toContain('<ellipse');
  });

  it('polar1D 环形点 spec → SVG 含散点 glyph', () => {
    const ringSpec: IRPlot = {
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'hours' },
      scales: [{ type: 'linear', name: 'a' }],
      coordinate: { type: 'polar1D', angle: 'a', radius: 1, startAngle: 0, endAngle: 360 },
      marks: [{ type: 'point', encodings: { position: { x: { field: 'h' } } } }],
      guides: [{ type: 'axis', dimension: 'x' }],
    };
    const svg = renderPlot(
      ringSpec,
      { hours: [{ h: 0 }, { h: 90 }, { h: 180 }, { h: 270 }] },
      { layout: { width: 320, height: 320 } },
    );

    expect(svg).toContain('<ellipse');
  });

  // rect heatmap spec → renderPlot 透传，纯 spec 驱动出每格 <rect>
  it('rect-vanilla-ssr-heatmap：双 band heatmap spec → SVG 含每格 <rect> + 填充色', () => {
    const heatmap: ExternalDatasets = {
      heat: [
        { rk: 'r0', ck: 'c0', v: 1 },
        { rk: 'r0', ck: 'c1', v: 5 },
        { rk: 'r1', ck: 'c0', v: 9 },
        { rk: 'r1', ck: 'c1', v: 3 },
      ],
    };
    const heatmapSpec: IRPlot = {
      namespace: 'plot',
      type: 'plot',
      data: {
        reference: 'heat',
        model: [
          { name: 'rk', type: 'categorical' },
          { name: 'ck', type: 'categorical' },
          { name: 'v', type: 'continuous' },
        ],
      },
      scales: [
        { type: 'band', name: 'rk' },
        { type: 'band', name: 'ck' },
        { type: 'sequential', name: 'heat', domain: [0, 9] },
      ],
      coordinate: { type: 'cartesian2D', x: 'rk', y: 'ck' },
      marks: [
        {
          type: 'interval',
          encodings: { color: { field: 'v', scale: 'heat' }, position: { x: { field: 'rk' }, y: { field: 'ck' } } },
          properties: { bounds: { x: { kind: 'band' }, y: { kind: 'band' } } },
        },
      ],
    };
    const svg = renderPlot(heatmapSpec, heatmap, { layout: { width: 360, height: 360 } });

    expect(svg).toContain('<svg');

    // 每格一个 <rect>（4 格）；填充色由 sequential 色阶 per-datum 取
    expect((svg.match(/<rect/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect(svg).toMatch(/fill="[^"]+"/);
  });

  it('rect 缺 color heatmap spec → SVG 含 <rect>（纯网格透传不崩）', () => {
    const grid: ExternalDatasets = {
      grid: [
        { day: 'Mon', hour: 'AM' },
        { day: 'Mon', hour: 'PM' },
        { day: 'Tue', hour: 'AM' },
      ],
    };
    const gridSpec: IRPlot = {
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'grid' },
      scales: [
        { type: 'band', name: 'day' },
        { type: 'band', name: 'hour' },
      ],
      coordinate: { type: 'cartesian2D', x: 'day', y: 'hour' },
      marks: [
        {
          type: 'interval',
          encodings: { position: { x: { field: 'day' }, y: { field: 'hour' } } },
          properties: { bounds: { x: { kind: 'band' }, y: { kind: 'band' } } },
        },
      ],
    };

    expect(renderPlot(gridSpec, grid, { layout: { width: 320, height: 320 } })).toMatch(/<rect/);
  });

  // text mark / datum label SSR，纯 spec 驱动贯通三包
  it('vanilla-label-ssr 宿主 label：interval label → <text> 元素 + 标签内容串', () => {
    const labelSpec: IRPlot = {
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'sales' },
      scales: [
        { type: 'band', name: 'x' },
        { type: 'linear', name: 'y' },
      ],
      coordinate: { type: 'cartesian2D', x: 'x', y: 'y' },
      marks: [
        {
          type: 'interval',
          encodings: { label: { text: 'revenue' }, position: { x: { field: 'month' }, y: { field: 'revenue' } } },
          properties: { label: { displayFormat: ',.0f', position: 'top', distance: 6 } },
        },
      ],
    };
    const svg = renderPlot(labelSpec, data, { layout: { width: 480, height: 300 } });

    expect(svg).toMatch(/<rect/);
    expect(svg).toContain('<text');

    // 标签内容（千分位格式后整数）出现在 SVG 文本里
    expect(svg).toContain('>10<');
    expect(svg).toContain('>14<');
  });

  it('vanilla-label-ssr 自由 TextMark：text mark → <text> 元素 + 字段值串', () => {
    const textSpec: IRPlot = {
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'labels' },
      scales: [
        { type: 'linear', name: 'x' },
        { type: 'linear', name: 'y' },
      ],
      coordinate: { type: 'cartesian2D', x: 'x', y: 'y' },
      marks: [{ type: 'point', encodings: { text: 'label', position: { x: { field: 'px' }, y: { field: 'py' } } } }],
    };
    const labels: ExternalDatasets = {
      labels: [
        { px: 1, py: 2, label: 'alpha' },
        { px: 3, py: 4, label: 'beta' },
      ],
    };
    const svg = renderPlot(textSpec, labels, { layout: { width: 480, height: 300 } });

    expect(svg).toContain('<text');
    expect(svg).toContain('alpha');
    expect(svg).toContain('beta');
  });

  // histogram（bin transform + interval x0/x1 连续 x 区间柱）SSR
  it('histogram bin + interval x0/x1 → SSR 出连续 x 直方柱（<path）', () => {
    const svg = renderPlot(createHistogramSpec(), histogramData, { layout: { width: 480, height: 300 } });

    expect(svg).toContain('<svg');

    // 连续 x 区间柱为矩形 Node → <rect>；紧贴排列（相邻柱 x 接续）
    expect(svg).toContain('<rect');
    expect((svg.match(/<rect/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });

  // 分组聚合柱（summarize transform → band 柱）SSR
  it('summarize groupBy sum → SSR 出聚合柱（<path）', () => {
    const orders: ExternalDatasets = {
      o: [
        { region: 'N', revenue: 3 },
        { region: 'N', revenue: 5 },
        { region: 'S', revenue: 2 },
      ],
    };
    const aggSpec: IRPlot = {
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'o' },
      transform: [
        {
          operation: {
            kind: 'summarize',
            params: {
              groupBy: ['region'],
              metrics: [{ kind: 'sum', field: 'revenue', as: 'total' }],
            },
          },
        },
      ],
      scales: [
        { type: 'band', name: 'x' },
        { type: 'linear', name: 'y' },
      ],
      coordinate: { type: 'cartesian2D', x: 'x', y: 'y' },
      marks: [{ type: 'interval', encodings: { position: { x: { field: 'region' }, y: { field: 'total' } } } }],
    };

    // 聚合柱（band 矩形 Node）→ <rect>；两组（N/S）两根柱
    const svg = renderPlot(aggSpec, orders, { layout: { width: 480, height: 300 } });

    expect(svg).toContain('<rect');
    expect((svg.match(/<rect/g) ?? []).length).toBe(2);
  });

  // jitter 确定性：同 seed 两次 SSR 渲染逐字节相同
  it('jitter 同 seed 两次 SSR 渲染逐字节相同（确定性 PRNG）', () => {
    const scatterPts: ExternalDatasets = {
      pts: [
        { dose: 1, response: 10 },
        { dose: 1, response: 12 },
        { dose: 2, response: 8 },
        { dose: 2, response: 9 },
      ],
    };
    const jitterSpec: IRPlot = {
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'pts' },
      transform: [{ operation: { kind: 'jitter', params: { axis: 'x', xField: 'dose', amount: 0.3, seed: 42 } } }],
      scales: [
        { type: 'linear', name: 'x' },
        { type: 'linear', name: 'y' },
      ],
      coordinate: { type: 'cartesian2D', x: 'x', y: 'y' },
      marks: [{ type: 'point', encodings: { position: { x: { field: 'dose' }, y: { field: 'response' } } } }],
    };
    const a = renderPlot(jitterSpec, scatterPts, { layout: { width: 480, height: 300 } });
    const b = renderPlot(jitterSpec, scatterPts, { layout: { width: 480, height: 300 } });

    expect(a).toBe(b);
    expect(a).toContain('<ellipse');
  });

  it('density transform + PathMark area spec → SSR 出闭合密度面积 path', () => {
    const svg = renderPlot(
      createDensityAreaSpec('samples', { bandwidth: { kind: 'value', value: 2 }, fillOpacity: 0.28 }),
      densityData,
      { layout: { width: 480, height: 300 } },
    );

    expect(svg).toContain('<svg');
    expect(svg).toContain('<path');
    expect(svg).toMatch(/fill="#60a5fa"/);
  });

  it('smooth transform + PathMark spec → SSR 出趋势线 path', () => {
    const svg = renderPlot(createSmoothTrendSpec(), smoothData, { layout: { width: 480, height: 300 } });

    expect(svg).toContain('<svg');
    expect(svg).toContain('<path');
    expect(svg).toContain('<ellipse');
  });

  it('stat-geom boxplot composition spec → SSR 复用 interval / reference / point', () => {
    const svg = renderPlot(createBoxplotComposition(), boxplotData, { layout: { width: 480, height: 300 } });

    expect(svg).toContain('<svg');
    expect(svg).toContain('<rect');
    expect(svg).toContain('<path');
    expect(svg).toContain('<ellipse');
  });
});

it('将注册的类别顺序呈现为其显式域', () => {
  const definition = defineFieldOrder({ name: 'length', compare: (a, b) => String(a).length - String(b).length });
  const ordered: IRPlot = {
    ...spec,
    data: {
      reference: 'sales',
      model: [
        { name: 'month', type: 'categorical', order: 'length' },
        { name: 'revenue', type: 'continuous' },
      ],
    },
    scales: [
      { name: 'x', type: 'band' },
      { name: 'y', type: 'linear' },
    ],
  };
  const rows = {
    sales: [
      { month: 'bbb', revenue: 1 },
      { month: 'a', revenue: 2 },
    ],
  };
  const expected: IRPlot = {
    ...ordered,
    data: {
      reference: 'sales',
      model: [
        { name: 'month', type: 'categorical', order: ['a', 'bbb'] },
        { name: 'revenue', type: 'continuous' },
      ],
    },
  };
  expect(renderPlot(ordered, rows, { definitions: { fieldOrders: [definition] } })).toEqual(renderPlot(expected, rows));
});
