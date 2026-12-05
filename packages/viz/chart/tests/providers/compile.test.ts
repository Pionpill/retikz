import type { CoreProviderContribution, IRChild, IRScene } from '@retikz/core';
import { ThemeMode, resolveCoreProviderDependencies, resolveDefaultCoreThemeColors } from '@retikz/core';
import type { ExternalDatasets } from '@retikz/data';
import {
  DataTransformBindingClass,
  DataTransformFieldEffect,
  DataTransformPhase,
  defineRegression,
  defineRegressionImplementation,
  defineTransform,
  defineTransformImplementation,
} from '@retikz/data';
import { pathClipProvider } from '@retikz/extension';
import type { JsonObject, PropertyPath } from '@retikz/foundation';
import { NonBlankStringSchema } from '@retikz/foundation';
import { FlexLayoutArtifactSchema } from '@retikz/layout';
import type { PlotsLoweringOptions } from '@retikz/plot';
import { PointMarkSchema, createPlotProviderContribution } from '@retikz/plot';
import { describe, expect, it } from 'vitest';
import { array, boolean, literal, number, strictObject, string } from 'zod';

import { ChartWarningCode } from '../../src';
import { defineChartMark, defineChartRecipe } from '../../src/_chart/contract';
import { createChartProviderContribution } from '../../src/_chart/providers';
import { createChartSourceSchema } from '../../src/_chart/schemas';
import { BubbleChartSchema, createBubbleChartProviderContribution } from '../../src/point/bubble';
import {
  ConnectedScatterChartSchema,
  createConnectedScatterChartProviderContribution,
} from '../../src/point/connected-scatter';
import { RangedDotChartSchema, createRangedDotChartProviderContribution } from '../../src/point/ranged-dot';
import { RegressionChartSchema, createRegressionChartProviderContribution } from '../../src/point/regression';
import { ScatterChartSchema, createScatterChartProviderContribution } from '../../src/point/scatter';
import { StripChartSchema, createStripChartProviderContribution } from '../../src/point/strip';
import { compileTestResult } from '../helpers/compilation';

const resolveDirectEncodings = (context: { encodings: Readonly<Record<string, unknown>> }) => ({
  encodings: context.encodings as JsonObject,
  transform: [],
  scales: [],
  positionScales: {},
  removedRecipeScales: new Set<string>(),
});

const rows = [
  { x: 1, y: 2, size: 3 },
  { x: 2, y: 4, size: 5 },
];

const sceneIdsOf = (primitives: ReadonlyArray<{ id?: string; children?: ReadonlyArray<unknown> }>): Array<string> =>
  primitives.flatMap(primitive => [
    ...(primitive.id === undefined ? [] : [primitive.id]),
    ...sceneIdsOf((primitive.children ?? []) as Array<{ id?: string; children?: ReadonlyArray<unknown> }>),
  ]);

/** 测试中递归检查 Scene 图元所需的最小结构 */
type ScenePrimitiveLike = {
  type: string;
  lines?: ReadonlyArray<{ text: string }>;
  children?: ReadonlyArray<ScenePrimitiveLike>;
  commands?: ReadonlyArray<{ kind?: string; to?: [number, number] }>;
  fill?: unknown;
  stroke?: unknown;
  strokeWidth?: number;
  dashPattern?: ReadonlyArray<number>;
  fillOpacity?: number;
  rx?: number;
  ry?: number;
  center?: readonly [number, number];
  cx?: number;
  cy?: number;
  radiusX?: number;
  radiusY?: number;
};

/** 递归收集指定类型的 Scene 图元 */
const scenePrimitivesOfType = (
  primitives: ReadonlyArray<ScenePrimitiveLike>,
  type: string,
): Array<ScenePrimitiveLike> =>
  primitives.flatMap(primitive => [
    ...(primitive.type === type ? [primitive] : []),
    ...scenePrimitivesOfType(primitive.children ?? [], type),
  ]);

const compileDefinitionsOf = (
  chartContributions: ReadonlyArray<CoreProviderContribution>,
  lowerOptions: PlotsLoweringOptions = {},
) => {
  const plot = createPlotProviderContribution({ 'scatter.rows': rows }, lowerOptions);
  return resolveCoreProviderDependencies({
    contributions: [...chartContributions, plot, { roots: [pathClipProvider.key], providers: [pathClipProvider] }],
  });
};

const sceneOf = (source: IRChild): IRScene => ({
  version: 1,
  type: 'scene',
  children: [source],
});

describe('Chart 提供者通过 Core 编译', () => {
  it('通过共享的 Plot 放置管线编译确定性笛卡尔带抖动', () => {
    const stripRows = [
      { category: 'A', value: 2 },
      { category: 'A', value: 3 },
      { category: 'A', value: 4 },
      { category: 'B', value: 5 },
      { category: 'B', value: 6 },
    ];
    const source = StripChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      id: 'strip-cartesian',
      data: { reference: 'strip.rows' },
      layout: { width: 480, height: 320 },
      recipe: {
        chartType: 'strip',
        encodings: {
          x: { field: 'category', scale: { operation: { type: 'point', name: 'category' } } },
          y: { field: 'value', scale: { operation: { type: 'linear', name: 'value' } } },
        },
        properties: { size: 6, jitter: { span: { kind: 'ratio', value: 1 }, seed: 17 } },
      },
    });
    const definitions = resolveCoreProviderDependencies({
      contributions: [
        createStripChartProviderContribution(),
        createPlotProviderContribution({ 'strip.rows': stripRows }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });

    const first = compileTestResult(sceneOf(source), definitions);
    const second = compileTestResult(sceneOf(source), definitions);
    const points = scenePrimitivesOfType(first.scene.primitives, 'ellipse');
    const centers = points
      .map(point => (point.cx === undefined || point.cy === undefined ? undefined : ([point.cx, point.cy] as const)))
      .filter((center): center is readonly [number, number] => center !== undefined);

    expect(points).toHaveLength(stripRows.length);
    expect(centers).toHaveLength(stripRows.length);
    expect(new Set(centers.slice(0, 3).map(center => center[0].toFixed(6))).size).toBeGreaterThan(1);
    expect(centers.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y))).toBe(true);
    expect(JSON.stringify(first.scene.primitives)).toBe(JSON.stringify(second.scene.primitives));
  });

  it.each([
    [
      'angle',
      {
        x: { field: 'category', scale: { operation: { type: 'point', name: 'category' } } },
        y: { field: 'value', scale: { operation: { type: 'linear', name: 'value' } } },
      },
    ],
    [
      'radius',
      {
        x: { field: 'value', scale: { operation: { type: 'linear', name: 'value' } } },
        y: { field: 'category', scale: { operation: { type: 'point', name: 'category' } } },
      },
    ],
  ] as const)('在离散 %s 角色上编译 Polar Strip 抖动', (_role, encodings) => {
    const stripRows = [
      { category: 'A', value: 2 },
      { category: 'A', value: 4 },
      { category: 'B', value: 6 },
    ];
    const source = StripChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      id: `strip-polar-${_role}`,
      data: { reference: 'strip.polar' },
      layout: { width: 420, height: 420 },
      coordinate: { type: 'polar2D', innerRadius: 0.25 },
      recipe: {
        chartType: 'strip',
        encodings,
        properties: { size: 4, jitter: { span: { kind: 'ratio', value: 0.5 }, seed: 9 } },
      },
    });
    const definitions = resolveCoreProviderDependencies({
      contributions: [
        createStripChartProviderContribution(),
        createPlotProviderContribution({ 'strip.polar': stripRows }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });

    const result = compileTestResult(sceneOf(source), definitions);
    const points = scenePrimitivesOfType(result.scene.primitives, 'ellipse');

    expect(points).toHaveLength(stripRows.length);
    expect(JSON.stringify(result.scene.primitives)).not.toMatch(/NaN|Infinity/);
  });

  it('允许空的 Strip 数据视图，但在没有 Strip 提供者的情况下会失败', () => {
    const source = StripChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      data: { reference: 'strip.empty' },
      recipe: {
        chartType: 'strip',
        encodings: {
          x: { field: 'category', scale: { operation: { type: 'point', name: 'category' } } },
          y: { field: 'value', scale: { operation: { type: 'linear', name: 'value' } } },
        },
      },
    });
    const definitions = resolveCoreProviderDependencies({
      contributions: [
        createStripChartProviderContribution(),
        createPlotProviderContribution({ 'strip.empty': [] }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });

    expect(scenePrimitivesOfType(compileTestResult(sceneOf(source), definitions).scene.primitives, 'ellipse')).toEqual(
      [],
    );
    expect(() =>
      compileTestResult(
        sceneOf(source),
        compileDefinitionsOf([createScatterChartProviderContribution()], { definitions: { positionAdjustments: [] } }),
      ),
    ).toThrow(/strip|recipe|provider/i);
  });

  it('对未分组的点复合标记中的每个图元使用第一个系列调色板颜色', () => {
    const defaultColor = resolveDefaultCoreThemeColors(ThemeMode.Light).categorical[0];
    const fixtures: ReadonlyArray<{
      source: IRChild;
      contribution: CoreProviderContribution;
      datasets: ExternalDatasets;
    }> = [
      {
        source: ConnectedScatterChartSchema.parse({
          namespace: 'chart',
          type: 'point',
          data: { reference: 'connected.default-color' },
          recipe: {
            chartType: 'connected-scatter',
            encodings: { x: 'x', y: 'y', order: 'order' },
            properties: { point: { size: 4 }, path: { strokeWidth: 7 } },
          },
        }),
        contribution: createConnectedScatterChartProviderContribution(),
        datasets: {
          'connected.default-color': [
            { x: 1, y: 2, order: 1 },
            { x: 2, y: 4, order: 2 },
            { x: 3, y: 5, order: 3 },
          ],
        },
      },
      {
        source: RangedDotChartSchema.parse({
          namespace: 'chart',
          type: 'point',
          data: { reference: 'ranged.default-color' },
          recipe: {
            chartType: 'ranged-dot',
            encodings: { category: 'category', start: 'start', end: 'end' },
            properties: { point: { size: 4 }, range: { strokeWidth: 7 } },
          },
        }),
        contribution: createRangedDotChartProviderContribution(),
        datasets: {
          'ranged.default-color': [
            { category: 'A', start: 1, end: 3 },
            { category: 'B', start: 2, end: 5 },
          ],
        },
      },
    ];

    for (const fixture of fixtures) {
      const definitions = resolveCoreProviderDependencies({
        contributions: [
          fixture.contribution,
          createPlotProviderContribution(fixture.datasets),
          { roots: [pathClipProvider.key], providers: [pathClipProvider] },
        ],
      });
      const result = compileTestResult(sceneOf(fixture.source), definitions);
      const paths = scenePrimitivesOfType(result.scene.primitives, 'path').filter(
        primitive => primitive.strokeWidth === 7,
      );
      const points = scenePrimitivesOfType(result.scene.primitives, 'ellipse');

      expect(paths.length).toBeGreaterThan(0);
      expect(points.length).toBeGreaterThan(0);
      expect(new Set(paths.map(path => path.stroke))).toEqual(new Set([defaultColor]));
      expect(new Set(points.map(point => point.fill))).toEqual(new Set([defaultColor]));
    }
  });

  it('使用连续系列调色板颜色进行未分组的回归观察和趋势', () => {
    const palette = resolveDefaultCoreThemeColors(ThemeMode.Light).categorical;
    const source = RegressionChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      data: { reference: 'regression.default-color' },
      recipe: {
        chartType: 'regression',
        encodings: { x: 'x', y: 'y' },
        properties: { sampleCount: 3, point: { size: 4 }, trend: { strokeWidth: 7 } },
      },
    });
    const definitions = resolveCoreProviderDependencies({
      contributions: [
        createRegressionChartProviderContribution(),
        createPlotProviderContribution({
          'regression.default-color': [
            { x: 1, y: 2 },
            { x: 2, y: 4 },
            { x: 3, y: 5 },
          ],
        }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });
    const result = compileTestResult(sceneOf(source), definitions);
    const trendPaths = scenePrimitivesOfType(result.scene.primitives, 'path').filter(
      primitive => primitive.strokeWidth === 7,
    );
    const observationPoints = scenePrimitivesOfType(result.scene.primitives, 'ellipse');

    expect(trendPaths.length).toBeGreaterThan(0);
    expect(observationPoints.length).toBeGreaterThan(0);
    expect(new Set(observationPoints.map(point => point.fill))).toEqual(new Set([palette[0]]));
    expect(new Set(trendPaths.map(path => path.stroke))).toEqual(new Set([palette[1]]));
  });

  it('按编写顺序编译打乱的连接散点行并桥接无效观察', () => {
    const connectedRows = [
      { series: 'A', x: 3, y: 3, order: 3 },
      { series: 'A', x: 1, y: 1, order: 1 },
      { series: 'A', x: 2, y: null, order: 2 },
      { series: 'A', x: 4, y: 4, order: 4 },
    ];
    const source = ConnectedScatterChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      data: { reference: 'connected.rows' },
      recipe: {
        chartType: 'connected-scatter',
        encodings: { x: 'x', y: 'y', order: 'order', series: 'series' },
        properties: { path: { connectNulls: true, stroke: '#0f766e', strokeWidth: 5 } },
      },
    });
    const definitions = resolveCoreProviderDependencies({
      contributions: [
        createConnectedScatterChartProviderContribution(),
        createPlotProviderContribution({ 'connected.rows': connectedRows }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });
    const result = compileTestResult(sceneOf(source), definitions);
    const trajectories = scenePrimitivesOfType(result.scene.primitives, 'path').filter(
      primitive => primitive.stroke === '#0f766e' && primitive.strokeWidth === 5,
    );
    const positions = trajectories.flatMap(
      trajectory => trajectory.commands?.flatMap(command => (Array.isArray(command.to) ? [command.to] : [])) ?? [],
    );
    const uniquePositions = [...new Map(positions.map(position => [JSON.stringify(position), position])).values()];

    expect(trajectories.some(trajectory => trajectory.dashPattern?.join(',') === '6,4')).toBe(true);
    expect(uniquePositions).toHaveLength(3);
    expect(uniquePositions.map(position => position[0])).toEqual(
      [...uniquePositions.map(position => position[0])].sort((a, b) => a - b),
    );
    expect(scenePrimitivesOfType(result.scene.primitives, 'ellipse')).toHaveLength(3);
    expect(JSON.stringify(result.scene.primitives)).not.toMatch(/NaN|Infinity/);
  });

  it('compiles Ranged Dot Points and Paths with shared colors, reversed and zero-length ranges', () => {
    const rangedRows = [
      { category: 'Forward', start: 1, end: 3, group: 'A' },
      { category: 'Reverse', start: 5, end: 2, group: 'B' },
      { category: 'Zero', start: 4, end: 4, group: 'A' },
    ];
    const source = RangedDotChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      data: { reference: 'ranged.rows' },
      recipe: {
        chartType: 'ranged-dot',
        encodings: { category: 'category', start: 'start', end: 'end', color: 'group' },
        properties: {
          point: { shape: 'circle', size: 9 },
          range: { strokeWidth: 7 },
        },
      },
    });
    const definitions = resolveCoreProviderDependencies({
      contributions: [
        createRangedDotChartProviderContribution(),
        createPlotProviderContribution({ 'ranged.rows': rangedRows }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });
    const result = compileTestResult(sceneOf(source), definitions);
    const connectors = scenePrimitivesOfType(result.scene.primitives, 'path').filter(
      primitive => primitive.strokeWidth === 7,
    );
    const endpoints = scenePrimitivesOfType(result.scene.primitives, 'ellipse');
    const connectorCommands = connectors.map(connector => connector.commands ?? []);
    const connectorColors = new Set(connectors.map(connector => connector.stroke));
    const endpointColors = new Set(endpoints.map(endpoint => endpoint.fill));

    expect(connectors).toHaveLength(3);
    expect(endpoints).toHaveLength(6);
    expect(endpoints.every(endpoint => endpoint.rx === endpoint.ry)).toBe(true);
    expect(endpointColors).toEqual(connectorColors);
    expect(
      connectorCommands.some(
        commands => commands[0]?.to?.[0] !== undefined && commands[0].to[0] > (commands[1]?.to?.[0] ?? Infinity),
      ),
    ).toBe(true);
    expect(
      connectorCommands.some(commands =>
        commands[0]?.to?.[0] !== undefined && commands[1]?.to?.[0] !== undefined
          ? commands[0].to[0] === commands[1].to[0]
          : false,
      ),
    ).toBe(true);
    expect(JSON.stringify(result.scene.primitives)).not.toMatch(/NaN|Infinity/);
  });

  it.each(['start', 'end'])('范围点缺失 %s 时跳过连接并保留有效端点与完整行', endpoint => {
    const source = RangedDotChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      data: { reference: 'ranged.invalid' },
      recipe: {
        chartType: 'ranged-dot',
        encodings: { category: 'category', start: 'start', end: 'end' },
        properties: { range: { strokeWidth: 7 } },
      },
    });
    const definitions = resolveCoreProviderDependencies({
      contributions: [
        createRangedDotChartProviderContribution(),
        createPlotProviderContribution({
          'ranged.invalid': [
            { category: 'A', start: 1, end: 2, [endpoint]: null },
            { category: 'B', start: 3, end: 4 },
          ],
        }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });
    const result = compileTestResult(sceneOf(source), definitions);
    const connectors = scenePrimitivesOfType(result.scene.primitives, 'path').filter(
      primitive => primitive.strokeWidth === 7,
    );
    expect(connectors).toHaveLength(1);
    expect(scenePrimitivesOfType(result.scene.primitives, 'ellipse')).toHaveLength(3);
    expect(JSON.stringify(result.scene.primitives)).not.toMatch(/NaN|Infinity/);
  });

  it.each([
    { authored: false, showPoints: undefined, customScale: false },
    { authored: true, showPoints: undefined, customScale: false },
    { authored: true, showPoints: false, customScale: true },
    { authored: true, showPoints: true, customScale: false },
    { authored: true, showPoints: false, customScale: false, method: { kind: 'auto' } },
    { authored: false, showPoints: undefined, customScale: false, method: { kind: 'auto' } },
  ])('分组回归按观测点开关编译趋势与分类图例：%j', ({ authored, showPoints, customScale, method }) => {
    const regressionRows = [
      { series: 'A', x: 1, y: 2 },
      { series: 'A', x: 2, y: 4 },
      { series: 'A', x: 3, y: 6 },
      { series: 'B', x: 1, y: 3 },
      { series: 'B', x: 2, y: 5 },
      { series: 'B', x: 3, y: 7 },
    ];
    const source = RegressionChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      id: 'regression',
      data: { reference: 'regression.rows' },
      recipe: {
        chartType: 'regression',
        encodings: {
          x: 'x',
          y: 'y',
          series: customScale
            ? { field: 'series', scale: { operation: { type: 'ordinal', name: 'customSeries' } } }
            : 'series',
        },
        ...(authored
          ? { marks: [{ kind: 'regression', override: true, ...(showPoints === undefined ? {} : { showPoints }) }] }
          : {}),
        properties: { ...(method === undefined ? {} : { method }), sampleCount: 3, trend: { strokeWidth: 7 } },
      },
    });
    const definitions = resolveCoreProviderDependencies({
      contributions: [
        createRegressionChartProviderContribution(),
        createPlotProviderContribution({ 'regression.rows': regressionRows }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });
    const result = compileTestResult(sceneOf(source), definitions);
    const serialized = JSON.stringify(result.scene.primitives);

    expect(sceneIdsOf(result.scene.primitives)).toContain('regression');
    expect(serialized).not.toContain('NaN');
    expect(serialized).not.toContain('Infinity');

    const observationPoints = scenePrimitivesOfType(result.scene.primitives, 'ellipse');
    const trendPaths = scenePrimitivesOfType(result.scene.primitives, 'path').filter(
      primitive => primitive.strokeWidth === 7,
    );

    expect(observationPoints).toHaveLength(!authored || showPoints ? regressionRows.length : 0);
    expect(trendPaths).toHaveLength(2);
    expect(new Set(trendPaths.map(path => path.stroke)).size).toBe(2);
    const labels = scenePrimitivesOfType(result.scene.primitives, 'text').flatMap(
      primitive => primitive.lines?.map(line => line.text) ?? [],
    );
    expect(labels).toEqual(expect.arrayContaining(['A', 'B']));
    if (!authored || showPoints)
      expect(new Set(observationPoints.map(point => point.fill))).toEqual(new Set(trendPaths.map(path => path.stroke)));
  });

  it('编译具有唯一 ID 和一个观察层的分组额外方法', () => {
    const regressionRows = [
      { series: 'A', x: 1, y: 2 },
      { series: 'A', x: 2, y: 4 },
      { series: 'A', x: 3, y: 6 },
      { series: 'B', x: 1, y: 3 },
      { series: 'B', x: 2, y: 5 },
      { series: 'B', x: 3, y: 7 },
    ];
    const source = RegressionChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      id: 'regression',
      data: { reference: 'regression.rows' },
      recipe: {
        chartType: 'regression',
        encodings: { x: 'x', y: 'y', series: 'series' },
        properties: {
          sampleCount: 3,
          trend: { strokeWidth: 7 },
          extraMethods: [{ method: { kind: 'quadratic' } }, { method: { kind: 'power' } }],
        },
      },
    });
    const definitions = resolveCoreProviderDependencies({
      contributions: [
        createRegressionChartProviderContribution(),
        createPlotProviderContribution({ 'regression.rows': regressionRows }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });
    const result = compileTestResult(sceneOf(source), definitions);
    const serialized = JSON.stringify(result.scene.primitives);

    expect(sceneIdsOf(result.scene.primitives)).toContain('regression');
    expect(serialized).not.toContain('NaN');
    expect(serialized).not.toContain('Infinity');

    const observationPoints = scenePrimitivesOfType(result.scene.primitives, 'ellipse');
    const trendPaths = scenePrimitivesOfType(result.scene.primitives, 'path').filter(
      primitive => primitive.strokeWidth === 7,
    );

    expect(observationPoints).toHaveLength(regressionRows.length);
    expect(trendPaths).toHaveLength(6);

    const ids = sceneIdsOf(result.scene.primitives);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(observationPoints.map(point => point.fill))).toEqual(new Set(trendPaths.map(path => path.stroke)));
  });

  it('当一个系列无法拟合时，中止整个回归编译', () => {
    const source = RegressionChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      data: { reference: 'regression.invalid' },
      recipe: {
        chartType: 'regression',
        encodings: { x: 'x', y: 'y', series: 'series' },
      },
    });
    const definitions = resolveCoreProviderDependencies({
      contributions: [
        createRegressionChartProviderContribution(),
        createPlotProviderContribution({
          'regression.invalid': [
            { series: 'A', x: 1, y: 2 },
            { series: 'A', x: 2, y: 4 },
            { series: 'B', x: 1, y: 3 },
          ],
        }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });

    expect(() => compileTestResult(sceneOf(source), definitions)).toThrow(/smooth|regression|series.*B|pairs/i);
  });

  it('当附加方法无法适应其他有效观察结果时中止', () => {
    const source = RegressionChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      data: { reference: 'rows' },
      recipe: {
        chartType: 'regression',
        encodings: { x: 'x', y: 'y' },
        properties: { extraMethods: [{ method: { kind: 'quadratic' } }] },
      },
    });
    const definitions = resolveCoreProviderDependencies({
      contributions: [
        createRegressionChartProviderContribution(),
        createPlotProviderContribution({
          rows: [
            { x: 1, y: 2 },
            { x: 2, y: 4 },
          ],
        }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });

    expect(() => compileTestResult(sceneOf(source), definitions)).toThrow(/smooth|regression|pairs|points/i);
  });

  it('当回归 Source 在没有具体提供者的情况下编译时，会失败', () => {
    const source = RegressionChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      data: { reference: 'scatter.rows' },
      recipe: { chartType: 'regression', encodings: { x: 'x', y: 'y' } },
    });

    expect(() =>
      compileTestResult(sceneOf(source), compileDefinitionsOf([createScatterChartProviderContribution()])),
    ).toThrow(/chartType|scatter|regression/i);
  });

  it('保持回归方面的身份与散点图和气泡不同', () => {
    const source = RegressionChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      id: 'regression-facet',
      data: { reference: 'regression.facet' },
      recipe: {
        chartType: 'regression',
        encodings: { x: 'x', y: 'y', column: 'panel' },
        properties: { sampleCount: 2, trend: { strokeWidth: 7 }, extraMethods: [{ method: { kind: 'power' } }] },
      },
    });
    const definitions = resolveCoreProviderDependencies({
      contributions: [
        createRegressionChartProviderContribution(),
        createPlotProviderContribution({
          'regression.facet': [
            { panel: 'left', x: 1, y: 2 },
            { panel: 'left', x: 2, y: 4 },
            { panel: 'right', x: 1, y: 3 },
            { panel: 'right', x: 2, y: 5 },
          ],
        }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });
    const primitives = compileTestResult(sceneOf(source), definitions).scene.primitives;
    const ids = sceneIdsOf(primitives);

    expect(scenePrimitivesOfType(primitives, 'ellipse')).toHaveLength(4);
    expect(scenePrimitivesOfType(primitives, 'path').filter(path => path.strokeWidth === 7)).toHaveLength(4);

    expect(ids.some(id => id.startsWith('__chart.regression.composition.facet.panel.'))).toBe(true);
    expect(ids.some(id => id.startsWith('__chart.scatter.composition.facet'))).toBe(false);
    expect(ids.some(id => id.startsWith('__chart.bubble.composition.facet'))).toBe(false);
  });

  it('通过共享点提供者编译 Bubble 并保留有限场景输出', () => {
    const source = BubbleChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      id: 'bubble',
      data: { reference: 'scatter.rows' },
      recipe: {
        chartType: 'bubble',
        encodings: { x: 'x', y: 'y', size: 'size' },
        properties: { color: '#d946ef' },
      },
    });

    const result = compileTestResult(
      sceneOf(source),
      compileDefinitionsOf([createScatterChartProviderContribution(), createBubbleChartProviderContribution()]),
    );
    const serializedScene = JSON.stringify(result.scene.primitives);

    expect(sceneIdsOf(result.scene.primitives)).toContain('bubble');
    expect(serializedScene).not.toContain('NaN');
    expect(serializedScene).not.toContain('Infinity');

    const bubblePrimitives = scenePrimitivesOfType(result.scene.primitives, 'ellipse').filter(
      primitive => primitive.fillOpacity === 0.7,
    );

    expect(bubblePrimitives).toHaveLength(rows.length);
    expect(bubblePrimitives.every(primitive => primitive.fill === '#d946ef')).toBe(true);
    expect(bubblePrimitives.every(primitive => primitive.stroke === primitive.fill)).toBe(true);
  });

  it('保持气泡面标识与散点图不同', () => {
    const source = BubbleChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      id: 'bubble-facet',
      data: { reference: 'scatter.rows' },
      recipe: {
        chartType: 'bubble',
        encodings: { x: 'x', y: 'y', size: 'size', column: 'size' },
      },
    });

    const result = compileTestResult(sceneOf(source), compileDefinitionsOf([createBubbleChartProviderContribution()]));
    const ids = sceneIdsOf(result.scene.primitives);

    expect(ids).toContain('__chart.bubble.composition.facet.panel._.3');
    expect(ids).toContain('__chart.bubble.composition.facet.panel._.5');
    expect(ids.some(id => id.startsWith('__chart.scatter.composition.facet'))).toBe(false);
  });

  it('保持零和单个气泡大小域有限', () => {
    for (const bubbleRows of [
      [
        { x: 1, y: 2, size: 0 },
        { x: 2, y: 4, size: 0 },
      ],
      [{ x: 1, y: 2, size: 5 }],
    ]) {
      const source = BubbleChartSchema.parse({
        namespace: 'chart',
        type: 'point',
        data: { reference: 'bubble.rows' },
        recipe: { chartType: 'bubble', encodings: { x: 'x', y: 'y', size: 'size' } },
      });
      const plot = createPlotProviderContribution({ 'bubble.rows': bubbleRows });
      const definitions = resolveCoreProviderDependencies({
        contributions: [
          createBubbleChartProviderContribution(),
          plot,
          { roots: [pathClipProvider.key], providers: [pathClipProvider] },
        ],
      });
      const result = compileTestResult(sceneOf(source), definitions);
      const serializedScene = JSON.stringify(result.scene.primitives);

      expect(serializedScene).not.toContain('NaN');
      expect(serializedScene).not.toContain('Infinity');
    }
  });

  it('自动尺寸映射拒绝负值，显式线性尺寸映射控制半径', () => {
    const negativeSource = BubbleChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      data: { reference: 'bubble.rows' },
      recipe: { chartType: 'bubble', encodings: { x: 'x', y: 'y', size: 'size' } },
    });
    const negativeDefinitions = resolveCoreProviderDependencies({
      contributions: [
        createBubbleChartProviderContribution(),
        createPlotProviderContribution({ 'bubble.rows': [{ x: 1, y: 2, size: -1 }] }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });

    expect(() => compileTestResult(sceneOf(negativeSource), negativeDefinitions)).toThrow(/size|sqrt|negative|domain/i);

    const linearSource = BubbleChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      data: { reference: 'bubble.rows' },
      recipe: {
        chartType: 'bubble',
        encodings: { x: 'x', y: 'y', size: { field: 'size', scale: { reference: 'linearSize' } } },
      },
      plotExtension: { scales: [{ type: 'linear', name: 'linearSize', domain: [0, 6], range: [3, 15] }] },
    });
    const linearDefinitions = resolveCoreProviderDependencies({
      contributions: [
        createBubbleChartProviderContribution(),
        createPlotProviderContribution({
          'bubble.rows': [
            { x: 1, y: 2, size: 0 },
            { x: 2, y: 4, size: 3 },
            { x: 3, y: 6, size: 6 },
          ],
        }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });

    const result = compileTestResult(sceneOf(linearSource), linearDefinitions);
    const bubbles = scenePrimitivesOfType(result.scene.primitives, 'ellipse').filter(
      primitive => primitive.fillOpacity === 0.7,
    );
    expect(bubbles).toHaveLength(3);
    const radii = bubbles
      .flatMap(primitive => (primitive.rx === undefined ? [] : [primitive.rx]))
      .toSorted((a, b) => a - b);
    expect(radii).toHaveLength(3);
    expect(radii[0]).toBeGreaterThan(0);
    expect(radii[1]).toBeCloseTo(radii[0] * 3, 1);
    expect(radii[2]).toBeCloseTo(radii[0] * 5, 1);
    expect(bubbles.every(primitive => primitive.rx === primitive.ry)).toBe(true);
  });

  it('当仅安装了 Scatter 配方的情况下编译 Bubble Source 时，会明确报错', () => {
    const source = BubbleChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      id: 'bubble-missing-provider',
      data: { reference: 'scatter.rows' },
      recipe: {
        chartType: 'bubble',
        encodings: { x: 'x', y: 'y', size: 'size' },
      },
    });

    expect(() =>
      compileTestResult(sceneOf(source), compileDefinitionsOf([createScatterChartProviderContribution()])),
    ).toThrow(/chartType|scatter|bubble/i);
  });

  it('presentation 的标题按 Core 的排版行数省略', () => {
    const source = ScatterChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      data: { reference: 'scatter.rows' },
      layout: { width: 800, height: 500 },
      presentation: { title: { text: 'Title\nHidden', layout: { textOverflow: { mode: 'ellipsis', maxLines: 1 } } } },
      recipe: { chartType: 'scatter', encodings: { x: 'x', y: 'y' } },
    });
    const result = compileTestResult(sceneOf(source), compileDefinitionsOf([createScatterChartProviderContribution()]));
    expect(scenePrimitivesOfType(result.scene.primitives, 'text').flatMap(p => p.lines?.map(l => l.text))).toContain(
      'Title…',
    );
  });

  it.each([120, 184, 248, 500])('适合 Plot 项目或报告 %ipx 演示空间不足', height => {
    const source = ScatterChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      id: 'scatter-presentation-height',
      data: { reference: 'scatter.rows' },
      layout: { width: 800, height },
      presentation: { title: { text: 'Scatter' }, subtitle: { text: 'Observations' } },
      recipe: {
        chartType: 'scatter',
        encodings: { x: 'x', y: 'y' },
      },
    });

    const definitions = compileDefinitionsOf([createScatterChartProviderContribution()]);
    if (height === 120) {
      expect(() => compileTestResult(sceneOf(source), definitions)).toThrow(/margins.*exceed.*canvas/);
      return;
    }

    const result = compileTestResult(sceneOf(source), definitions);
    const artifact = result.artifacts.find(value => value.type === 'flexLayout');
    if (artifact === undefined) throw new Error('Expected Chart presentation FlexLayout compile artifact');

    const flex = FlexLayoutArtifactSchema.parse(artifact.value);
    const plotItem = flex.items.find(item => item.key === 'chart.plot');
    if (plotItem === undefined) throw new Error('Expected Chart Plot presentation item');

    expect(plotItem.slotBounds.height).toBeGreaterThan(0);
    expect(plotItem.slotBounds.height).toBeLessThan(height);
    expect(flex.container.contentBounds.y + flex.container.contentBounds.height).toBeLessThanOrEqual(height);
    expect(plotItem.slotBounds.y + plotItem.slotBounds.height).toBeCloseTo(
      flex.container.contentBounds.y + flex.container.contentBounds.height,
    );
  });

  it('在一个 Scene 中编译 Scatter，并安装其提供者贡献', () => {
    const scene: IRScene = {
      version: 1,
      type: 'scene',
      children: [
        ScatterChartSchema.parse({
          namespace: 'chart',
          type: 'point',
          id: 'scatter',
          data: { reference: 'scatter.rows' },
          recipe: {
            chartType: 'scatter',
            encodings: { x: 'x', y: 'y' },
            properties: { color: '#ef4444' },
            marks: [{ kind: 'scatter', override: true, properties: { opacity: 0.5 } }],
          },
          plotExtension: {
            marks: [
              {
                type: 'path',
                encodings: { order: 'x', position: { x: { field: 'x' }, y: { field: 'size' } } },
                properties: { stroke: '#2563eb' },
              },
            ],
          },
        }),
      ],
    };

    const warnings: Array<{ code: string }> = [];
    const result = compileTestResult(scene, {
      ...compileDefinitionsOf([createScatterChartProviderContribution()]),
      onWarn: warning => warnings.push({ code: warning.code }),
    });

    expect(result.scene.primitives).toHaveLength(1);
    expect(sceneIdsOf(result.scene.primitives)).toContain('scatter');
    expect(JSON.stringify(result.scene.primitives)).toContain('#2563eb');
    expect(warnings).toEqual([]);
  });

  it('在通过其提供者进行编译之前，使用所选的 Scatter schema 解析未知的 JSON', () => {
    const unknownJson: unknown = {
      namespace: 'chart',
      type: 'point',
      id: 'scatter-json',
      data: { reference: 'scatter.rows' },
      recipe: { chartType: 'scatter', encodings: { x: 'x', y: 'y' } },
    };
    const source = ScatterChartSchema.parse(unknownJson);
    const result = compileTestResult(sceneOf(source), compileDefinitionsOf([createScatterChartProviderContribution()]));

    expect(source.recipe.chartType).toBe('scatter');
    expect(sceneIdsOf(result.scene.primitives)).toContain('scatter-json');
  });

  it('当 Scatter 编码方面通过提供者链进行编译时，保留 Plot 面板标识', () => {
    const source = ScatterChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      id: 'scatter-facet',
      data: { reference: 'scatter.rows' },
      recipe: {
        chartType: 'scatter',
        encodings: { x: 'x', y: 'y', column: { field: 'size' } },
      },
    });

    const result = compileTestResult(sceneOf(source), compileDefinitionsOf([createScatterChartProviderContribution()]));
    const ids = sceneIdsOf(result.scene.primitives);

    expect(ids).toContain('__chart.scatter.composition.facet.panel._.3');
    expect(ids).toContain('__chart.scatter.composition.facet.panel._.5');
  });

  it('在 Chart 编码解析结果和 Plot 下沉之间共享自定义运行时定义', () => {
    const copyField = defineTransform({
      kind: 'copy-chart-field',
      paramsSchema: strictObject({ field: NonBlankStringSchema, as: NonBlankStringSchema }),
      inputFields: operation => [operation.params.field],
      outputModel: operation => ({
        kind: 'preserve',
        outputs: [{ field: operation.params.as, type: { from: operation.params.field } }],
      }),
      schedule: {
        phase: DataTransformPhase.FieldDerive,
        bindingClass: DataTransformBindingClass.Field,
        fieldEffect: DataTransformFieldEffect.Preserve,
      },
    });
    const copyFieldImplementation = defineTransformImplementation({
      definition: copyField,
      apply: (inputRows, operation) =>
        inputRows.map(row => ({ ...row, [operation.params.as]: row[operation.params.field] })),
    });
    const lowerOptions: PlotsLoweringOptions = {
      definitions: { transforms: [copyField] },
      implementations: { transforms: [copyFieldImplementation] },
    };
    const source = ScatterChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      id: 'scatter-custom-transform',
      data: { reference: 'scatter.rows' },
      plotExtension: {
        transform: [{ operation: { kind: 'copy-chart-field', params: { field: 'x', as: 'copiedX' } } }],
      },
      recipe: {
        chartType: 'scatter',
        encodings: {
          x: 'copiedX',
          y: 'y',
        },
      },
    });

    const result = compileTestResult(
      sceneOf(source),
      compileDefinitionsOf([createScatterChartProviderContribution([], lowerOptions)], lowerOptions),
    );

    expect(sceneIdsOf(result.scene.primitives)).toContain('scatter-custom-transform');
  });

  it('当解析的 schema 与安装的 chartType 提供者不一致时，报告诊断错误', () => {
    const source = ScatterChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      id: 'scatter-mismatch',
      data: { reference: 'scatter.rows' },
      recipe: { chartType: 'scatter', encodings: { x: 'x', y: 'y' } },
    });

    const warnings: Array<{ code: string; message: string }> = [];
    const result = compileTestResult(sceneOf(source), {
      ...compileDefinitionsOf([]),
      onWarn: warning => warnings.push({ code: warning.code, message: warning.message }),
    });

    expect(result.scene.primitives).toHaveLength(0);
    expect(warnings).toEqual([
      expect.objectContaining({
        code: 'COMPOSITE_NOT_REGISTERED',
        message: expect.stringMatching(/chart\.point|scatter|provider/i),
      }),
    ]);
  });

  it('附加不匹配的覆盖并通过 Core 报告一个 Chart 警告', () => {
    const markSchema = strictObject({ kind: literal('annotation'), override: boolean().optional() });
    const sourceSchema = createChartSourceSchema(
      'fixture',
      strictObject({
        chartType: literal('warning-fixture'),
        encodings: strictObject({ x: string(), y: string() }),
        marks: array(markSchema).optional(),
      }),
    );
    const annotation = defineChartMark({
      kind: 'annotation',
      schema: markSchema,
      resolve: () => ({
        marks: [
          PointMarkSchema.parse({
            type: 'point',
            encodings: { position: { x: { field: 'x' }, y: { field: 'y' } } },
            properties: { opacity: { overall: 0.25 } },
          }),
        ],
      }),
    });
    const recipe = defineChartRecipe({
      chartType: 'warning-fixture',
      encodingSlots: ['x', 'y'],
      schema: sourceSchema,
      consumes: { encodings: ['x', 'y'], properties: [] },
      marks: [{ definition: annotation, inherit: {} }],
      resolveEncodings: resolveDirectEncodings,
      resolve: () => ({
        scaffold: {
          scales: [],
          spatial: { coordinate: { type: 'cartesian2D' }, replaceable: true },
        },
        semanticMarks: [
          {
            kind: 'semantic',
            plotMarks: [
              PointMarkSchema.parse({
                type: 'point',
                encodings: { position: { x: { field: 'x' }, y: { field: 'y' } } },
              }),
            ],
          },
        ],
      }),
    });
    const source = sourceSchema.parse({
      namespace: 'chart',
      type: 'fixture',
      data: { reference: 'scatter.rows' },
      recipe: {
        chartType: 'warning-fixture',
        encodings: { x: 'x', y: 'y' },
        marks: [{ kind: 'annotation', override: true }],
      },
    });
    const warnings: Array<{ code: string; path: PropertyPath }> = [];

    const result = compileTestResult(sceneOf(source), {
      ...compileDefinitionsOf([createChartProviderContribution({ family: 'fixture', recipe })]),
      onWarn: warning => warnings.push({ code: warning.code, path: warning.path }),
    });

    expect(result.scene.primitives).not.toHaveLength(0);
    expect(warnings).toEqual([
      {
        code: ChartWarningCode.MarkOverrideTargetNotFound,
        path: ['children', 0, 'recipe', 'marks', 0, 'override'],
      },
    ]);
  });
});

describe('点感知编译边界', () => {
  it('编译分类 Strip 自动结束和完全显式填充', () => {
    const sourceOf = (domainPadding?: number) =>
      StripChartSchema.parse({
        namespace: 'chart',
        type: 'point',
        data: { reference: 'strip.padding' },
        layout: { width: 400, height: 300 },
        recipe: {
          chartType: 'strip',
          encodings: {
            x: { field: 'category', scale: { operation: { type: 'point', name: 'category' } } },
            y: { field: 'value', scale: { operation: { type: 'linear', name: 'value' } } },
          },
          properties: { autoPadding: 'point-aware', ...(domainPadding === undefined ? {} : { domainPadding }) },
        },
      });
    const definitions = resolveCoreProviderDependencies({
      contributions: [
        createStripChartProviderContribution(),
        createPlotProviderContribution({
          'strip.padding': [
            { category: 'A', value: 2 },
            { category: 'B', value: 4 },
          ],
        }),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });

    expect(compileTestResult(sceneOf(sourceOf()), definitions).scene.primitives.length).toBeGreaterThan(0);
    expect(compileTestResult(sceneOf(sourceOf(0)), definitions).scene.primitives.length).toBeGreaterThan(0);
  });
});

describe('注册回归编译', () => {
  const definition = defineRegression({
    schema: strictObject({ kind: literal('custom-polynomial'), degree: number().default(2) }),
  });
  const definitionImplementation = defineRegressionImplementation({
    definition,
    fit: (_pairs, operation) => ({ predict: x => x ** operation.degree }),
  });
  const lowerOptions = {
    definitions: { regressions: [definition] },
    implementations: { regressions: [definitionImplementation] },
  };

  const compile = (properties: JsonObject) => {
    const source = RegressionChartSchema.parse({
      namespace: 'chart',
      type: 'point',
      data: { reference: 'rows' },
      recipe: { chartType: 'regression', encodings: { x: 'x', y: 'y' }, properties },
    });
    const definitions = resolveCoreProviderDependencies({
      contributions: [
        createRegressionChartProviderContribution([], lowerOptions),
        createPlotProviderContribution({ rows }, lowerOptions),
        { roots: [pathClipProvider.key], providers: [pathClipProvider] },
      ],
    });

    return compileTestResult(sceneOf(source), definitions);
  };

  it.each([false, true])('使用继承或覆盖曲线的主要趋势和额外趋势的自定义方法 auto=%s', auto => {
    const result = compile({
      method: auto ? { kind: 'auto', candidates: ['linear', 'custom-polynomial'] } : { kind: 'custom-polynomial' },
      sampleCount: 6,
      trend: { strokeWidth: 7 },
      extraMethods: [
        {
          method: auto
            ? { kind: 'auto', candidates: [{ kind: 'custom-polynomial', degree: 1 }] }
            : { kind: 'custom-polynomial', degree: 1 },
        },
        { method: { kind: 'custom-polynomial' }, trend: { curve: 'linear' } },
      ],
    });
    const paths = scenePrimitivesOfType(result.scene.primitives, 'path').filter(path => path.strokeWidth === 7);

    expect(paths).toHaveLength(3);
    expect(paths[0].commands?.some(command => command.kind === 'cubic')).toBe(true);
    expect(paths[1].commands?.some(command => command.kind === 'cubic')).toBe(true);
    expect(paths[2].commands).toHaveLength(6);
    expect(scenePrimitivesOfType(result.scene.primitives, 'ellipse')).toHaveLength(rows.length);
  });

  it('准确定位附加方法中的参数错误', () => {
    expect(() => compile({ extraMethods: [{ method: { kind: 'custom-polynomial', unexpected: true } }] })).toThrow(
      /extraMethods/,
    );
  });
});
