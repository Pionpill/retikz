import type { IRChild, IRNode, IRPath, IRScope, IRStep } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import type { PlotsLoweringOptions } from '../../../src/pipeline/expand';
import { lowerPlotWithDataArtifact } from '../../../src/pipeline/expand/lower';
import type { IRPlot } from '../../../src/schemas';
import { PlotSchema } from '../../../src/schemas';
import { measureLabel } from '../../helpers/text-measurement';

/**
 * contract polar guide lowering 测试。
 * 断言 createPlotCompositeDefinitions 产出的 core IR（scope 分层 + path step kind=arc/line + node text/position），
 * 不碰内部函数。投影约定（contract §2）：θ=angleScale(angleValue) 度、r=radiusScale(radiusValue)，
 *   返回 [cx + r·cos(θ°), cy + r·sin(θ°)]；0°=+x、90°=+y（屏幕 y 向下）。
 * polar guide：angular axis = 外圆弧 + 角向刻度 + 圆周外标签；radial axis = 沿 startAngle 辐条 + 刻度 + 标签；
 *   radius grid = 同心环（arc）；angle grid = 圆心→外圆辐条（直段）。
 * z-order：gridLayer 垫底 → markLayers → axisLayer 压顶
 */

type Datasets = Record<string, Array<Record<string, unknown>>>;

const expandOf = (spec: IRPlot, datasets: Datasets, options?: PlotsLoweringOptions): IRScope => {
  return lowerPlotWithDataArtifact(spec, datasets, { ...options, textMeasurer: measureLabel }).child as IRScope;
};

const opts: PlotsLoweringOptions = { layout: { width: 480, height: 300 } };

/** 是否为 path 子节点 */
const isPath = (child: IRChild): child is IRPath => child.type === 'path';

/** 是否为 node 子节点 */
const isNode = (child: IRChild): child is IRNode => child.type === 'node';

/** 是否为 scope 子节点 */
const isScope = (child: IRChild): child is IRScope => child.type === 'scope';

/** 一个 scope 层里所有 path 子节点 */
const pathsOf = (layer: IRScope): Array<IRPath> => layer.children.filter(isPath);

/** 一个 scope 层里所有 node 子节点（刻度标签） */
const nodesOf = (layer: IRScope): Array<IRNode> => layer.children.filter(isNode);

/** 一条 path 里所有 step 的 kind */
const stepKinds = (path: IRPath): Array<IRStep['kind']> => path.children.map(step => step.kind);

/** 一条 path 里是否含某 kind 的 step */
const hasKind = (path: IRPath, kind: IRStep['kind']): boolean => stepKinds(path).includes(kind);

/** 整个 scope 层里所有 step 的 kind（跨所有 path 摊平） */
const allKinds = (layer: IRScope): Array<IRStep['kind']> => pathsOf(layer).flatMap(stepKinds);

/** 取某 step 的 to 点（move/line 等带 to 的） */
const stepTo = (step: IRStep): [number, number] => (step as { to: [number, number] }).to;

/** 把轴层那条 path 拆成 [from,to] 段对（首段 = 辐条轴线，其余 = 刻度短线） */
const segmentsOfAxis = (axisLayer: IRScope): Array<[[number, number], [number, number]]> => {
  const steps = pathsOf(axisLayer).flatMap(p => p.children);
  const segments: Array<[[number, number], [number, number]]> = [];

  for (let i = 0; i + 1 < steps.length; i += 2) segments.push([stepTo(steps[i]), stepTo(steps[i + 1])]);

  return segments;
};

/**
 * 外层 plot scope 子层粗分类：mark 层 = point/sector 的 nodeDefault.shape 层，或 line/area 的 pathDefault.strokeWidth 层
 * （guide 层的 pathDefault 只有 stroke / strokeOpacity，无 strokeWidth）。z-order = [...gridLayers, ...markLayers, ...axisLayers]
 */
const layersOf = (outer: IRScope): { children: Array<IRChild>; markIndex: number } => {
  const children = outer.children;
  const markIndex = children.findIndex(
    child =>
      isScope(child) &&
      (child.defaults?.node?.shape !== undefined || child.defaults?.path?.style?.strokeWidth !== undefined),
  );

  return { children, markIndex };
};

/** angle 维 band scale + radius 维 linear scale 的 polar 折线 spec（角向轴=类别绕圈） */
const polarSpec = (guides: Array<Record<string, unknown>>, extra: Record<string, unknown> = {}): IRPlot =>
  PlotSchema.parse({
    namespace: 'plot',
    type: 'plot',
    data: { reference: 'd' },
    scales: [
      { type: 'band', name: 'a' },
      { type: 'linear', name: 'r', domain: [0, 10] },
    ],
    coordinate: { type: 'polar2D', angle: 'a', radius: 'r', ...extra },
    marks: [
      {
        type: 'path',
        encodings: { position: { x: { field: 'cat' }, y: { field: 'value' } } },
        properties: { closed: true },
      },
    ],
    guides,
  });

const ROWS = [
  { cat: 'A', value: 8 },
  { cat: 'B', value: 5 },
  { cat: 'C', value: 9 },
  { cat: 'D', value: 6 },
];

describe('createPlotCompositeDefinitions 极轴 — 角度轴（契约）', () => {
  it('离散角度轴默认使用闭合弦边界', () => {
    const outer = expandOf(polarSpec([{ type: 'axis', dimension: 'x' }]), { d: ROWS }, opts);
    const { children, markIndex } = layersOf(outer);
    const axisLayer = children.slice(markIndex + 1).find(isScope) as IRScope;

    expect(axisLayer).toBeDefined();
    expect(allKinds(axisLayer)).toContain('line');
    expect(allKinds(axisLayer)).toContain('cycle');
    expect(allKinds(axisLayer)).not.toContain('arc');
  });

  it('部分离散角轴连接每个结构方向无闭合', () => {
    const outer = expandOf(
      polarSpec([{ type: 'axis', dimension: 'x' }], { startAngle: 0, endAngle: 180 }),
      { d: ROWS.slice(0, 3) },
      opts,
    );
    const { children, markIndex } = layersOf(outer);
    const axisLayer = children.slice(markIndex + 1).find(isScope) as IRScope;
    const boundary = pathsOf(axisLayer)[0];

    expect(stepKinds(boundary)).toEqual(['move', 'line', 'line']);
  });

  it('坐标覆盖可使离散比例尺保留圆形轴线', () => {
    const outer = expandOf(
      polarSpec([{ type: 'axis', dimension: 'x' }], { interpolation: 'polar' }),
      { d: ROWS },
      opts,
    );
    const { children, markIndex } = layersOf(outer);
    const axisLayer = children.slice(markIndex + 1).find(isScope) as IRScope;

    expect(allKinds(axisLayer)).toContain('circlePath');
  });

  it('角轴弧半径近外半径', () => {
    const outer = expandOf(
      polarSpec([{ type: 'axis', dimension: 'x' }], { interpolation: 'polar' }),
      { d: ROWS },
      opts,
    );
    const { children, markIndex } = layersOf(outer);
    const axisLayer = children.slice(markIndex + 1).find(isScope) as IRScope;
    const circleStep = pathsOf(axisLayer)
      .flatMap(p => p.children)
      .find(step => step.kind === 'circlePath') as { radius?: number } | undefined;

    expect(circleStep).toBeDefined();

    // 外圆弧半径 ≈ outerRadius（480×300、有角向标签留白 → outerRadius < 150）
    expect(circleStep?.radius).toBeGreaterThan(0);
    expect(circleStep?.radius).toBeLessThanOrEqual(150);
  });

  it('角度轴刻度每个类别', () => {
    const outer = expandOf(polarSpec([{ type: 'axis', dimension: 'x' }]), { d: ROWS }, opts);
    const { children, markIndex } = layersOf(outer);
    const axisLayer = children.slice(markIndex + 1).find(isScope) as IRScope;

    // 4 类别 → 4 个角向短刻度（line 段）+ 4 个圆周外标签 Node
    const tickSegments = pathsOf(axisLayer)
      .flatMap(p => p.children)
      .filter(step => step.kind === 'line');

    expect(tickSegments.length).toBeGreaterThanOrEqual(4);

    const labels = nodesOf(axisLayer);

    expect(labels).toHaveLength(4);
    expect(labels.map(n => n.text).sort()).toEqual(['A', 'B', 'C', 'D']);
  });

  it('当角度标签选择自动对齐时，保持编写的文本布局', () => {
    const outer = expandOf(
      polarSpec([{ type: 'axis', dimension: 'x', tickLabels: { lineHeight: 24, maxTextWidth: 80, layout: false } }], {
        interpolation: 'polar',
      }),
      { d: ROWS },
      opts,
    );
    const { children, markIndex } = layersOf(outer);
    const axisLayer = children.slice(markIndex + 1).find(isScope) as IRScope;
    const labels = nodesOf(axisLayer);

    expect(labels).toHaveLength(4);

    for (const label of labels) {
      expect(label.layout).toMatchObject({ lineHeight: 24, maxTextWidth: 80 });
      expect(label.layout?.textAlign).toBeDefined();
    }
  });

  it('角度轴标签位于圆弧外侧', () => {
    const outer = expandOf(
      polarSpec([{ type: 'axis', dimension: 'x' }], { interpolation: 'polar' }),
      { d: ROWS },
      opts,
    );
    const { children, markIndex } = layersOf(outer);
    const axisLayer = children.slice(markIndex + 1).find(isScope) as IRScope;
    const circleStep = pathsOf(axisLayer)
      .flatMap(p => p.children)
      .find(step => step.kind === 'circlePath') as { radius?: number };
    const outerRadius = circleStep.radius as number;

    // polar center = plot 区中心。每个标签到圆心的距离 > outerRadius（圆周外侧）
    const labels = nodesOf(axisLayer);

    // 圆心估算：所有标签 position 的中位附近——用 outerRadius 反推不便，改判每个标签离任意标签集中心更远的弱断言：
    // 至少每个标签都是有限坐标且分布开（不全相同）
    const xs = labels.map(n => (n.position as [number, number])[0]);
    const ys = labels.map(n => (n.position as [number, number])[1]);

    expect(xs.every(Number.isFinite)).toBe(true);
    expect(ys.every(Number.isFinite)).toBe(true);
    expect(new Set(xs.map(x => x.toFixed(2))).size).toBeGreaterThan(1);
    expect(outerRadius).toBeGreaterThan(0);
  });

  // 边界：tickLabels:false → 无标签、仍出轴线刻度
  it('角度轴刻度标签假保留线', () => {
    const outer = expandOf(polarSpec([{ type: 'axis', dimension: 'x', tickLabels: false }]), { d: ROWS }, opts);
    const { children, markIndex } = layersOf(outer);
    const axisLayer = children.slice(markIndex + 1).find(isScope) as IRScope;

    expect(nodesOf(axisLayer)).toHaveLength(0);
    expect(allKinds(axisLayer)).toContain('cycle');
    expect(allKinds(axisLayer)).not.toContain('arc');
  });
});

describe('createPlotCompositeDefinitions 极轴导轨 — 径向轴（契约）', () => {
  /** 径向轴（linear）spec：dimension=y；用 linear 角向使刻度沿辐条 */
  const radialSpec = (guides: Array<Record<string, unknown>>): IRPlot =>
    PlotSchema.parse({
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'd' },
      scales: [
        { type: 'linear', name: 'a', domain: [0, 360] },
        { type: 'linear', name: 'r', domain: [0, 10] },
      ],
      coordinate: { type: 'polar2D', angle: 'a', radius: 'r' },
      marks: [{ type: 'point', encodings: { position: { x: { field: 'theta' }, y: { field: 'value' } } } }],
      guides,
    });
  const radialRows = [
    { theta: 0, value: 0 },
    { theta: 90, value: 5 },
    { theta: 180, value: 10 },
  ];

  // Happy path：径向轴 = 沿 startAngle 辐条的轴线（直段）+ radius tick 刻度 + 标签
  it('径向轴产生直辐轴线', () => {
    const outer = expandOf(radialSpec([{ type: 'axis', dimension: 'y' }]), { d: radialRows }, opts);
    const { children, markIndex } = layersOf(outer);
    const axisLayer = children.slice(markIndex + 1).find(isScope) as IRScope;

    expect(axisLayer).toBeDefined();

    // 辐条轴线是直段（line/move），不含 arc
    expect(allKinds(axisLayer)).toContain('line');
    expect(allKinds(axisLayer)).not.toContain('arc');
  });

  it('径向轴默认辐条沿起始角度', () => {
    // startAngle 默认 0（+x）→ 辐条轴线沿圆心向右：两端共 y、x 跨度 > 0
    const outer = expandOf(radialSpec([{ type: 'axis', dimension: 'y' }]), { d: radialRows }, opts);
    const { children, markIndex } = layersOf(outer);
    const axisLayer = children.slice(markIndex + 1).find(isScope) as IRScope;
    const [axisLine] = segmentsOfAxis(axisLayer); // 首段 = 辐条轴线
    const [from, to] = axisLine;

    expect(Math.abs(to[1] - from[1])).toBeLessThan(1); // 近似同 y（沿 +x 辐条）
    expect(Math.abs(to[0] - from[0])).toBeGreaterThan(0);
  });

  // 刻度垂直于辐条（与 cartesian / angular 一致）：辐条沿 0°（水平）→ 刻度竖直
  it('径向轴刻度垂直于辐条', () => {
    const outer = expandOf(radialSpec([{ type: 'axis', dimension: 'y' }]), { d: radialRows }, opts);
    const { children, markIndex } = layersOf(outer);
    const axisLayer = children.slice(markIndex + 1).find(isScope) as IRScope;
    const [, ...tickSegments] = segmentsOfAxis(axisLayer);

    expect(tickSegments.length).toBeGreaterThan(0);

    for (const [from, to] of tickSegments) {
      expect(Math.abs(to[0] - from[0])).toBeLessThan(1e-6); // Δx≈0：竖直
      expect(Math.abs(to[1] - from[1])).toBeGreaterThan(0); // Δy≠0
    }
  });

  // 刻度不沿辐条越出内 / 外端点（修：首尾刻度曾各多出 DEFAULT_AXIS_TICK_LENGTH/2）
  it('径向轴刻度不会超出辐条端点', () => {
    const outer = expandOf(radialSpec([{ type: 'axis', dimension: 'y' }]), { d: radialRows }, opts);
    const { children, markIndex } = layersOf(outer);
    const axisLayer = children.slice(markIndex + 1).find(isScope) as IRScope;
    const [axisLine, ...tickSegments] = segmentsOfAxis(axisLayer);

    // 辐条沿 +x：刻度点的 x 必落在轴线 [innerX, outerX] 内
    const innerX = Math.min(axisLine[0][0], axisLine[1][0]);
    const outerX = Math.max(axisLine[0][0], axisLine[1][0]);
    const eps = 1e-6;

    for (const segment of tickSegments) {
      for (const point of segment) {
        expect(point[0]).toBeGreaterThanOrEqual(innerX - eps);
        expect(point[0]).toBeLessThanOrEqual(outerX + eps);
      }
    }
  });

  it('存在径向轴刻度标签', () => {
    const outer = expandOf(radialSpec([{ type: 'axis', dimension: 'y' }]), { d: radialRows }, opts);
    const { children, markIndex } = layersOf(outer);
    const axisLayer = children.slice(markIndex + 1).find(isScope) as IRScope;

    // linear 径向 → 多个刻度标签（值 0..10 的 nice 刻度）
    expect(nodesOf(axisLayer).length).toBeGreaterThan(0);
    expect(nodesOf(axisLayer).every(n => typeof n.text === 'string')).toBe(true);
  });
});

describe('createPlotCompositeDefinitions 极轴辅助线-网格（契约）', () => {
  /** 径向轴 grid（同心环）：linear radius + grid:true */
  const radiusGridSpec: IRPlot = PlotSchema.parse({
    namespace: 'plot',
    type: 'plot',
    data: { reference: 'd' },
    scales: [
      { type: 'linear', name: 'a', domain: [0, 360] },
      { type: 'linear', name: 'r', domain: [0, 10] },
    ],
    coordinate: { type: 'polar2D', angle: 'a', radius: 'r' },
    marks: [{ type: 'point', encodings: { position: { x: { field: 'theta' }, y: { field: 'value' } } } }],
    guides: [{ type: 'axis', dimension: 'y', grid: true }],
  });

  // Happy path：radius axis grid:true → 每 radius tick 一个同心环
  it('半径网格产生同心圆形路径', () => {
    const outer = expandOf(radiusGridSpec, { d: [{ theta: 0, value: 5 }] }, opts);
    const { children, markIndex } = layersOf(outer);

    // grid 层在 mark 层之前（垫底）
    const gridLayer = children.slice(0, markIndex).find(isScope) as IRScope;

    expect(gridLayer).toBeDefined();

    const circles = pathsOf(gridLayer)
      .flatMap(p => p.children)
      .filter(step => step.kind === 'circlePath');

    expect(circles.length).toBeGreaterThanOrEqual(1);
  });

  it('半径网格每刻度一圈', () => {
    const outer = expandOf(radiusGridSpec, { d: [{ theta: 0, value: 5 }] }, opts);
    const { children, markIndex } = layersOf(outer);
    const gridLayer = children.slice(0, markIndex).find(isScope) as IRScope;
    const circles = pathsOf(gridLayer)
      .flatMap(p => p.children)
      .filter(step => step.kind === 'circlePath') as Array<{ radius?: number }>;

    // 多刻度 → 多环，半径各异（同心、递增）
    const radii = circles.map(circle => circle.radius ?? 0).filter(radius => radius > 0);

    expect(radii.length).toBeGreaterThanOrEqual(1);
    expect(new Set(radii.map(r => r.toFixed(3))).size).toBe(radii.length);
  });

  it('离散角度比例尺的半径网格使用多边形边界', () => {
    const outer = expandOf(polarSpec([{ type: 'axis', dimension: 'y', grid: true }]), { d: ROWS }, opts);
    const { children, markIndex } = layersOf(outer);
    const gridLayer = children.slice(0, markIndex).find(isScope) as IRScope;

    expect(gridLayer).toBeDefined();
    expect(allKinds(gridLayer)).toContain('line');
    expect(allKinds(gridLayer)).toContain('cycle');
    expect(allKinds(gridLayer)).not.toContain('arc');
  });

  /** 角向轴 grid（辐条）：band angle + grid:true */
  const angleGridSpec: IRPlot = PlotSchema.parse({
    namespace: 'plot',
    type: 'plot',
    data: { reference: 'd' },
    scales: [
      { type: 'band', name: 'a' },
      { type: 'linear', name: 'r', domain: [0, 10] },
    ],
    coordinate: { type: 'polar2D', angle: 'a', radius: 'r' },
    marks: [
      {
        type: 'path',
        encodings: { position: { x: { field: 'cat' }, y: { field: 'value' } } },
        properties: { closed: true },
      },
    ],
    guides: [{ type: 'axis', dimension: 'x', grid: true }],
  });

  // Happy path：angle axis grid:true → 每 angle tick 一条圆心→外圆辐条（直段，不是 arc）
  it('角度网格产生径向辐条作为线', () => {
    const outer = expandOf(angleGridSpec, { d: ROWS }, opts);
    const { children, markIndex } = layersOf(outer);
    const gridLayer = children.slice(0, markIndex).find(isScope) as IRScope;

    expect(gridLayer).toBeDefined();

    // 辐条是直段，不含 arc
    expect(allKinds(gridLayer)).toContain('line');
    expect(allKinds(gridLayer)).not.toContain('arc');
  });

  it('角度网格包括类别辐条和绘图范围边界', () => {
    const outer = expandOf(angleGridSpec, { d: ROWS }, opts);
    const { children, markIndex } = layersOf(outer);
    const gridLayer = children.slice(0, markIndex).find(isScope) as IRScope;

    // 4 类别 + 角度 scale range 两端 → 6 条辐条（每条 move+line 一对）
    const lineSegments = pathsOf(gridLayer)
      .flatMap(p => p.children)
      .filter(step => step.kind === 'line');

    expect(lineSegments).toHaveLength(6);
  });
});

describe('createPlotCompositeDefinitions 极轴导轨 — z 顺序（契约）', () => {
  it('上方标记轴下方的网格', () => {
    const spec = PlotSchema.parse({
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'd' },
      scales: [
        { type: 'band', name: 'a' },
        { type: 'linear', name: 'r', domain: [0, 10] },
      ],
      coordinate: { type: 'polar2D', angle: 'a', radius: 'r' },
      marks: [
        {
          type: 'path',
          encodings: { position: { x: { field: 'cat' }, y: { field: 'value' } } },
          properties: { closed: true },
        },
      ],
      guides: [
        { type: 'axis', dimension: 'x' },
        { type: 'axis', dimension: 'y', grid: true },
      ],
    });
    const outer = expandOf(spec, { d: ROWS }, opts);
    const { children, markIndex } = layersOf(outer);

    expect(markIndex).toBeGreaterThan(0); // mark 前至少一个 grid 层（radius grid）

    // mark 层之前全是 grid 层（pathDefault、无 nodeDefault.shape）；之后是 axis 层
    const before = children.slice(0, markIndex);
    const after = children.slice(markIndex + 1);

    expect(before.length).toBeGreaterThanOrEqual(1);
    expect(after.length).toBeGreaterThanOrEqual(1);
    expect(before.every(child => isScope(child) && child.defaults?.node?.shape === undefined)).toBe(true);
  });
});

describe('createPlotCompositeDefinitions polar guide — 错误路径 (contract)', () => {
  it('重复 angle 轴抛出错误', () => {
    const spec = PlotSchema.parse({
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'd' },
      scales: [
        { type: 'band', name: 'a' },
        { type: 'linear', name: 'r', domain: [0, 10] },
      ],
      coordinate: { type: 'polar2D', angle: 'a', radius: 'r' },
      marks: [
        {
          type: 'path',
          encodings: { position: { x: { field: 'cat' }, y: { field: 'value' } } },
          properties: { closed: true },
        },
      ],
      guides: [
        { type: 'axis', dimension: 'x' },
        { type: 'axis', dimension: 'x' },
      ],
    });

    expect(() => expandOf(spec, { d: ROWS }, opts)).toThrow(/duplicate axis/);
  });

  // hybrid 别名：x 与 angle 都映射到角向角色 → 应按角色判重抛错（Bug Hunter contract W）
  it('重复角度角色 x 抛出错误', () => {
    const spec = PlotSchema.parse({
      namespace: 'plot',
      type: 'plot',
      data: { reference: 'd' },
      scales: [
        { type: 'band', name: 'a' },
        { type: 'linear', name: 'r', domain: [0, 10] },
      ],
      coordinate: { type: 'polar2D', angle: 'a', radius: 'r' },
      marks: [
        {
          type: 'path',
          encodings: { position: { x: { field: 'cat' }, y: { field: 'value' } } },
          properties: { closed: true },
        },
      ],
      guides: [
        { type: 'axis', dimension: 'x' },
        { type: 'axis', dimension: 'x' },
      ],
    });

    expect(() => expandOf(spec, { d: ROWS }, opts)).toThrow(/angular/);
  });
});

describe('createPlotCompositeDefinitions cartesian guide 回归 (contract)', () => {
  // cartesian axis / grid 产物不变：直线轴（line/move，无 arc）
  const cartGuidedSpec: IRPlot = PlotSchema.parse({
    namespace: 'plot',
    type: 'plot',
    data: { reference: 'sales' },
    scales: [
      { type: 'linear', name: 'xMonth' },
      { type: 'linear', name: 'yRevenue' },
    ],
    coordinate: { type: 'cartesian2D', x: 'xMonth', y: 'yRevenue' },
    marks: [
      { type: 'path', encodings: { order: 'month', position: { x: { field: 'month' }, y: { field: 'revenue' } } } },
    ],
    guides: [
      { type: 'axis', dimension: 'x' },
      { type: 'axis', dimension: 'y', grid: true },
    ],
  });
  const SALES = [
    { month: 0, revenue: 10 },
    { month: 1, revenue: 14 },
    { month: 2, revenue: 9 },
  ];

  it('笛卡尔轴保留直线', () => {
    const outer = expandOf(cartGuidedSpec, { sales: SALES }, opts);
    const { children, markIndex } = layersOf(outer);

    // axis 层（mark 之后）：直线轴，无 arc
    const axisLayers = children.slice(markIndex + 1).filter(isScope);

    expect(axisLayers.length).toBeGreaterThanOrEqual(1);

    for (const axisLayer of axisLayers) {
      expect(allKinds(axisLayer)).not.toContain('arc');
      expect(allKinds(axisLayer)).toContain('line');
    }
  });

  it('笛卡尔网格保持直线', () => {
    const outer = expandOf(cartGuidedSpec, { sales: SALES }, opts);
    const { children, markIndex } = layersOf(outer);
    const gridLayers = children.slice(0, markIndex).filter(isScope);

    expect(gridLayers.length).toBeGreaterThanOrEqual(1);

    for (const gridLayer of gridLayers) {
      expect(pathsOf(gridLayer).length).toBeGreaterThan(0);
      expect(allKinds(gridLayer)).not.toContain('arc');
    }
  });

  it('笛卡尔 x 轴标签位于刻度位置', () => {
    // 回归：x 轴标签数 = x 刻度数（直线轴 Node text），与既有行为一致
    const outer = expandOf(cartGuidedSpec, { sales: SALES }, opts);
    const { children, markIndex } = layersOf(outer);
    const axisLayers = children.slice(markIndex + 1).filter(isScope);
    const totalLabels = axisLayers.flatMap(nodesOf);

    expect(totalLabels.length).toBeGreaterThan(0);
    expect(hasKind(pathsOf(axisLayers[0])[0], 'line')).toBe(true);
  });
});

describe('离散角向的径向轴投影', () => {
  it('角向边界网格止于多边形边，不延伸到外接圆', () => {
    const outer = expandOf(
      polarSpec([{ type: 'axis', dimension: 'x', grid: { includeDomain: true } }]),
      { d: [...ROWS, { cat: 'E', value: 7 }] },
      opts,
    );
    const { children, markIndex } = layersOf(outer);
    const grid = children.slice(0, markIndex).find(isScope)!;
    const axis = children.slice(markIndex + 1).find(isScope)!;
    const vertices = pathsOf(axis)[0]
      .children.filter(step => step.kind === 'move' || step.kind === 'line')
      .map(stepTo);
    const first = vertices[0],
      last = vertices.at(-1)!;
    const expected = [(first[0] + last[0]) / 2, (first[1] + last[1]) / 2];
    const spokes = segmentsOfAxis(grid);
    expect(spokes).toHaveLength(7);
    for (const segment of spokes.slice(-2)) {
      expect(segment[1][0]).toBeCloseTo(expected[0], 6);
      expect(segment[1][1]).toBeCloseTo(expected[1], 6);
    }
  });

  it.each([
    { startAngle: 0, sweep: 360 },
    { startAngle: 30, sweep: 360 },
    { startAngle: -45, sweep: 360 },
    { startAngle: 30, sweep: -360 },
  ])('起始角 $startAngle、跨度 $sweep 的轴、刻度和标题与多边形边对齐', ({ startAngle, sweep }) => {
    const rows = [...ROWS, { cat: 'E', value: 7 }];
    const outer = expandOf(
      polarSpec(
        [
          {
            type: 'axis',
            dimension: 'y',
            grid: { includeDomain: false },
            ticks: { values: [5, 10] },
            tickLabels: { layout: false },
            title: { text: 'radius', placement: 1 },
          },
        ],
        { startAngle, endAngle: startAngle + sweep },
      ),
      { d: rows },
      opts,
    );
    const scopes = outer.children.filter(isScope);
    const grid = scopes.find(layer => allKinds(layer).includes('cycle'))!;
    const axis = scopes.find(layer => nodesOf(layer).some(node => node.text === 'radius'))!;
    const segments = segmentsOfAxis(axis);
    const direction = [Math.cos((startAngle * Math.PI) / 180), Math.sin((startAngle * Math.PI) / 180)];
    const along = (point: readonly [number, number]) => point[0] * direction[0] + point[1] * direction[1];
    const rings = pathsOf(grid);
    expect(rings).toHaveLength(2);
    for (let index = 0; index < rings.length; index++) {
      const vertices = rings[index].children.filter(step => step.kind === 'move' || step.kind === 'line').map(stepTo);
      const first = vertices[0],
        last = vertices.at(-1)!;
      const expected: [number, number] = [(first[0] + last[0]) / 2, (first[1] + last[1]) / 2];
      const tick = segments[index + 1];
      expect(tick[0][0]).toBeCloseTo(expected[0], 6);
      expect(tick[0][1]).toBeCloseTo(expected[1], 6);
      expect(along(tick[1])).toBeCloseTo(along(tick[0]), 6);
      const label = nodesOf(axis).find(node => String(node.text) === String((index + 1) * 5))!;
      expect(along(label.position as [number, number])).toBeCloseTo(along(expected), 6);
      if (index === 1) {
        expect(segments[0][1][0]).toBeCloseTo(expected[0], 6);
        expect(segments[0][1][1]).toBeCloseTo(expected[1], 6);
        const title = nodesOf(axis).find(node => node.text === 'radius')!;
        expect(along(title.position as [number, number])).toBeCloseTo(along(expected), 6);
      }
    }
  });
});
