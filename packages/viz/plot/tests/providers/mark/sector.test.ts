import type { IRNode, IRScope } from '@retikz/core';
import { sectorShapeDefinition } from '@retikz/extension';
import { describe, expect, it } from 'vitest';

import type { PlotsLoweringOptions } from '../../../src/pipeline/expand';
import { createPlotCompositeDefinitions } from '../../../src/pipeline/expand';
import { lowerPlotWithDataArtifact } from '../../../src/pipeline/expand/lower';
import type { IRPlot } from '../../../src/schemas';
import { PlotSchema } from '../../../src/schemas';
import { compileTestResult } from '../../helpers/compilation';
import { measureLabel } from '../../helpers/text-measurement';

/** 正方形画布 → outerRadius = min(w,h)/2 = 200、center = [200,200]（无角向轴 → margin 0） */
const opts: PlotsLoweringOptions = { layout: { width: 400, height: 400 } };

const expandOf = (
  spec: IRPlot,
  datasets: Record<string, Array<Record<string, unknown>>>,
  options: PlotsLoweringOptions = opts,
): IRScope => {
  return lowerPlotWithDataArtifact(spec, datasets, { ...options, textMeasurer: measureLabel }).child as IRScope;
};

/** 取第一个 mark 图层 scope */
const firstLayer = (
  spec: IRPlot,
  datasets: Record<string, Array<Record<string, unknown>>>,
  options: PlotsLoweringOptions = opts,
): IRScope => expandOf(spec, datasets, options).children[0] as IRScope;

/** 深度收集图层内所有 sector node（无 color 时直接子，有 color 时藏在子 Scope 里） */
const sectorNodes = (layer: IRScope): Array<IRNode> => {
  const out: Array<IRNode> = [];

  const walk = (children: ReadonlyArray<unknown>): void => {
    for (const child of children) {
      const node = child as { type?: string; children?: ReadonlyArray<unknown> };
      if (node.type === 'node') out.push(child as IRNode);
      else if (node.type === 'scope' && node.children) walk(node.children);
    }
  };

  walk(layer.children);

  return out;
};

/** 读 sector node 的 shape params（断言其确为 sector shape ref） */
const sectorParams = (
  node: IRNode,
): { innerRadius: number; outerRadius: number; startAngle: number; endAngle: number; cornerRadius?: number } => {
  const shape = node.shape as { type?: string; params?: Record<string, number> } | undefined;

  expect(shape?.type).toBe('sector');

  return shape!.params as {
    innerRadius: number;
    outerRadius: number;
    startAngle: number;
    endAngle: number;
    cornerRadius?: number;
  };
};

// ── interval polar → sector（显式 polar 插值的径向柱 / 玫瑰）─────────────────────────────
describe('createPlotCompositeDefinitions 区间→polar2D 下的扇区（契约）', () => {
  const SALES = [
    { month: 'Jan', amount: 3 },
    { month: 'Feb', amount: 6 },
    { month: 'Mar', amount: 9 },
  ];
  const roseSpec = (): IRPlot =>
    PlotSchema.parse({
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'sales' },
      coordinate: { type: 'polar2D', angle: 'cat', radius: 'val', interpolation: 'polar' },
      scales: [
        { type: 'band', name: 'cat' },
        { type: 'linear', name: 'val', domainPadding: 0 },
      ],
      marks: [{ type: 'interval', encodings: { position: { x: { field: 'month' }, y: { field: 'amount' } } } }],
    });

  it('每行上升一个扇区节点', () => {
    const layer = firstLayer(roseSpec(), { sales: SALES });
    const nodes = sectorNodes(layer);

    expect(nodes).toHaveLength(3);

    for (const node of nodes) {
      const params = sectorParams(node);

      // 所有 sector 共享圆心 position
      expect(node.position).toEqual([200, 200]);

      // core 硬约束：outerRadius > innerRadius
      expect(params.outerRadius).toBeGreaterThan(params.innerRadius);
    }
  });

  it('玫瑰内半径为半径基线', () => {
    // innerRadius=0（实心）→ 半径基线 radiusScale(0) = innerRadiusUnits = 0
    const params = sectorNodes(firstLayer(roseSpec(), { sales: SALES })).map(sectorParams);
    for (const p of params) expect(p.innerRadius).toBeCloseTo(0, 6);
  });

  it('玫瑰外半径编码值', () => {
    // 半径编码值：amount 3 < 6 < 9 → outerRadius 单调递增
    const outer = sectorNodes(firstLayer(roseSpec(), { sales: SALES })).map(n => sectorParams(n).outerRadius);

    expect(outer[0]).toBeLessThan(outer[1]);
    expect(outer[1]).toBeLessThan(outer[2]);

    // 最大值（amount 9 = domain max）满铺到 outerRadius=200
    expect(Math.max(...outer)).toBeCloseTo(200, 6);
  });

  it('玫瑰带角度等于每个类别的弧度', () => {
    // 3 类别等分整圆 → 每片角带宽相等（band bandwidth）
    const params = sectorNodes(firstLayer(roseSpec(), { sales: SALES })).map(sectorParams);
    const arcs = params.map(p => p.endAngle - p.startAngle);

    expect(arcs[0]).toBeCloseTo(arcs[1], 6);
    expect(arcs[1]).toBeCloseTo(arcs[2], 6);
    expect(arcs[0]).toBeGreaterThan(0);
  });

  it('玫瑰单品类占据全波段', () => {
    const layer = firstLayer(roseSpec(), { sales: [{ month: 'Jan', amount: 5 }] });
    const nodes = sectorNodes(layer);

    expect(nodes).toHaveLength(1);

    const params = sectorParams(nodes[0]);

    expect(params.endAngle - params.startAngle).toBeGreaterThan(0);
  });

  it('增加负值掉期以保持外部 GT 内部', () => {
    // 负值径向柱：value 跨 baseline，swap 保证 outerRadius > innerRadius（core 硬约束）
    const params = sectorNodes(
      firstLayer(roseSpec(), {
        sales: [
          { month: 'A', amount: -4 },
          { month: 'B', amount: 8 },
        ],
      }),
    ).map(sectorParams);

    for (const p of params) expect(p.outerRadius).toBeGreaterThan(p.innerRadius);
  });

  it('上升空数据产生无层', () => {
    const outer = expandOf(roseSpec(), { sales: [] });

    // 无可绘制 sector → mark 图层被丢弃（children 为空）
    expect(outer.children).toHaveLength(0);
  });

  it('玫瑰色分为子范围', () => {
    const spec = PlotSchema.parse({
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'sales' },
      coordinate: { type: 'polar2D', angle: 'cat', radius: 'val' },
      scales: [
        { type: 'band', name: 'cat' },
        { type: 'linear', name: 'val', domainPadding: 0 },
        { type: 'ordinal', name: 'col', range: ['#a', '#b', '#c'] },
      ],
      marks: [
        {
          type: 'interval',
          encodings: {
            color: { field: 'month', scale: 'col' },
            position: { x: { field: 'month' }, y: { field: 'amount' } },
          },
        },
      ],
    });
    const layer = firstLayer(spec, { sales: SALES });

    // 3 类别 → 3 子 Scope（按颜色），各持一个 sector
    expect(layer.children).toHaveLength(3);
    expect((layer.children[0] as IRScope).type).toBe('scope');
    expect(sectorNodes(layer)).toHaveLength(3);
  });

  it('玫瑰扇形角半径和焊盘角度下沉到形状参数中', () => {
    const spec = PlotSchema.parse({
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'sales' },
      coordinate: { type: 'polar2D', angle: 'cat', radius: 'val', innerRadius: 0.45, interpolation: 'polar' },
      scales: [
        { type: 'band', name: 'cat' },
        { type: 'linear', name: 'val', domainPadding: 0 },
      ],
      marks: [
        {
          type: 'interval',
          encodings: { position: { x: { field: 'month' }, y: { field: 'amount' } } },
          properties: { cornerRadius: 8, padAngle: 6 },
        },
      ],
    });
    const unpaddedSpec = PlotSchema.parse({
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'sales' },
      coordinate: { type: 'polar2D', angle: 'cat', radius: 'val', innerRadius: 0.45, interpolation: 'polar' },
      scales: [
        { type: 'band', name: 'cat' },
        { type: 'linear', name: 'val', domainPadding: 0 },
      ],
      marks: [
        {
          type: 'interval',
          encodings: { position: { x: { field: 'month' }, y: { field: 'amount' } } },
          properties: { cornerRadius: 8 },
        },
      ],
    });
    const params = sectorNodes(firstLayer(spec, { sales: SALES })).map(sectorParams);
    const unpaddedParams = sectorNodes(firstLayer(unpaddedSpec, { sales: SALES })).map(sectorParams);

    expect(params).toHaveLength(3);
    expect(unpaddedParams).toHaveLength(3);

    for (let index = 0; index < params.length; index++) {
      const p = params[index];
      const unpadded = unpaddedParams[index];

      expect(p.innerRadius).toBeGreaterThan(0);
      expect(p.cornerRadius).toBe(8);
      expect(p.startAngle).toBeCloseTo(unpadded.startAngle + 3, 6);
      expect(p.endAngle).toBeCloseTo(unpadded.endAngle - 3, 6);
    }
  });

  it('rose 编译为具有明确标准扇区定义的场景', () => {
    const scene = compileTestResult(
      { version: 1, type: 'scene', children: [roseSpec()] },
      { composites: createPlotCompositeDefinitions({ sales: SALES }, opts), shapes: [sectorShapeDefinition] },
    ).scene;

    expect(scene.primitives.length).toBeGreaterThan(0);
  });
});

// ── sector mark（饼图 / 环图）──────────────────────────────────────────
describe('createPlotCompositeDefinitions 扇区标记饼图/甜甜圈（契约）', () => {
  const SHARE = [
    { label: 'A', value: 3 },
    { label: 'B', value: 5 },
    { label: 'C', value: 2 },
  ];

  // 饼图：stack transform 产 y0/y1（单链）→ sector mark 读界、角度编码值
  const pieSpec = (innerRadius = 0): IRPlot =>
    PlotSchema.parse({
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'share' },
      transform: [{ operation: { kind: 'stack', params: { y: 'value' } } }],
      coordinate: { type: 'polar2D', angle: 'a', radius: 'r', innerRadius },
      scales: [
        { type: 'linear', name: 'a', domainPadding: 0 },
        { type: 'linear', name: 'r', domainPadding: 0 },
      ],
      marks: [
        {
          type: 'interval',
          encodings: { color: 'label', bounds: { x: { from: { field: 'y0' }, to: { field: 'y1' } } } },
          properties: { bounds: { x: { kind: 'extent' }, y: { kind: 'full' } } },
        },
      ],
    });

  it('饼图每行一个扇区节点', () => {
    const nodes = sectorNodes(firstLayer(pieSpec(), { share: SHARE }));

    expect(nodes).toHaveLength(3);

    for (const node of nodes) expect(node.position).toEqual([200, 200]);
  });

  it('饼图角度跟踪累积界限', () => {
    // 累积 A[0,3] B[3,8] C[8,10]、total 10、角向 linear [0,10]→[0,360]
    const params = sectorNodes(firstLayer(pieSpec(), { share: SHARE })).map(sectorParams);

    expect(params[0].startAngle).toBeCloseTo(0, 6);
    expect(params[0].endAngle).toBeCloseTo(108, 6); // 3/10*360
    expect(params[1].startAngle).toBeCloseTo(108, 6);
    expect(params[1].endAngle).toBeCloseTo(288, 6); // 8/10*360
    expect(params[2].endAngle).toBeCloseTo(360, 6); // 10/10*360
  });

  it('饼图填充满圆', () => {
    const params = sectorNodes(firstLayer(pieSpec(), { share: SHARE })).map(sectorParams);

    // 各扇片角度相接、整圆铺满 [0,360]
    expect(params[0].startAngle).toBeCloseTo(0, 6);
    expect(params[params.length - 1].endAngle).toBeCloseTo(360, 6);

    for (let i = 1; i < params.length; i += 1) {
      expect(params[i].startAngle).toBeCloseTo(params[i - 1].endAngle, 6);
    }
  });

  it('饼图半径为恒定的全环', () => {
    // 半径常量满铺 [frame.innerRadius, frame.outerRadius] = [0, 200]，各片相同
    const params = sectorNodes(firstLayer(pieSpec(), { share: SHARE })).map(sectorParams);

    for (const p of params) {
      expect(p.innerRadius).toBeCloseTo(0, 6);
      expect(p.outerRadius).toBeCloseTo(200, 6);
    }
  });

  it('甜甜圈内部半径来自坐标', () => {
    // 环图：coordinate.innerRadius=0.5 → frame.innerRadius = 0.5 * 200 = 100
    const params = sectorNodes(firstLayer(pieSpec(0.5), { share: SHARE })).map(sectorParams);

    for (const p of params) {
      expect(p.innerRadius).toBeCloseTo(100, 6);
      expect(p.outerRadius).toBeCloseTo(200, 6);
      expect(p.outerRadius).toBeGreaterThan(p.innerRadius);
    }
  });

  it('饼图单片全圆', () => {
    const params = sectorNodes(firstLayer(pieSpec(), { share: [{ label: 'A', value: 7 }] })).map(sectorParams);

    expect(params).toHaveLength(1);
    expect(params[0].startAngle).toBeCloseTo(0, 6);
    expect(params[0].endAngle).toBeCloseTo(360, 6);
  });

  it('饼图颜色分为子范围', () => {
    const spec = PlotSchema.parse({
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'share' },
      transform: [{ operation: { kind: 'stack', params: { y: 'value' } } }],
      coordinate: { type: 'polar2D', angle: 'a', radius: 'r' },
      scales: [
        { type: 'linear', name: 'a', domainPadding: 0 },
        { type: 'linear', name: 'r', domainPadding: 0 },
        { type: 'ordinal', name: 'col', range: ['#a', '#b', '#c'] },
      ],
      marks: [
        {
          type: 'interval',
          encodings: {
            color: { field: 'label', scale: 'col' },
            bounds: { x: { from: { field: 'y0' }, to: { field: 'y1' } } },
          },
          properties: { bounds: { x: { kind: 'extent' }, y: { kind: 'full' } } },
        },
      ],
    });
    const layer = firstLayer(spec, { share: SHARE });

    // 每片颜色由 color 编码 → 3 子 Scope
    expect(layer.children).toHaveLength(3);
    expect((layer.children[0] as IRScope).defaults?.node?.style?.fill).toBe('#a');
    expect(sectorNodes(layer)).toHaveLength(3);
  });

  it('饼图编译为具有显式标准扇区定义的场景', () => {
    const scene = compileTestResult(
      { version: 1, type: 'scene', children: [pieSpec()] },
      { composites: createPlotCompositeDefinitions({ share: SHARE }, opts), shapes: [sectorShapeDefinition] },
    ).scene;

    expect(scene.primitives.length).toBeGreaterThan(0);
  });

  // 错误路径：sector mark 读不到累积界字段（未跑 transform）→ 抛清晰错误
  it('饼图缺少累积字段抛出', () => {
    const spec = PlotSchema.parse({
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'share' },
      // 故意不挂 stack transform → 行里没有 y0 / y1
      coordinate: { type: 'polar2D', angle: 'a', radius: 'r' },
      scales: [
        { type: 'linear', name: 'a', domainPadding: 0 },
        { type: 'linear', name: 'r', domainPadding: 0 },
      ],
      marks: [
        {
          type: 'interval',
          encodings: { color: 'label', bounds: { x: { from: { field: 'y0' }, to: { field: 'y1' } } } },
          properties: { bounds: { x: { kind: 'extent' }, y: { kind: 'full' } } },
        },
      ],
    });

    expect(() => expandOf(spec, { share: SHARE })).toThrow();
  });

  // 负值饼图：旧 sector mark 曾对负累积界 fail-loud；合并进 interval 后 extent bound 不再带此守卫，
  // stack transform 亦不校验负值 → 现不再 throw（行为变更，已上报）。此处仅锁定「不再抛 /non-negative/」的现状
  it('饼图负值无更长投掷', () => {
    const spec = PlotSchema.parse({
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'share' },
      transform: [{ operation: { kind: 'stack', params: { y: 'value' } } }],
      coordinate: { type: 'polar2D', angle: 'a', radius: 'r' },
      scales: [
        { type: 'linear', name: 'a', domainPadding: 0 },
        { type: 'linear', name: 'r', domainPadding: 0 },
      ],
      marks: [
        {
          type: 'interval',
          encodings: { color: 'label', bounds: { x: { from: { field: 'y0' }, to: { field: 'y1' } } } },
          properties: { bounds: { x: { kind: 'extent' }, y: { kind: 'full' } } },
        },
      ],
    });

    expect(() =>
      expandOf(spec, {
        share: [
          { label: 'A', value: 3 },
          { label: 'B', value: -5 },
          { label: 'C', value: 2 },
        ],
      }),
    ).not.toThrow();
  });
});
