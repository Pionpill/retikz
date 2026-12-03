import { DEFAULT_CANONICAL_THEME } from '@retikz/core';
import { resolveCoordinateRegistry } from '@retikz/plot';
import { describe, expect, it } from 'vitest';
import { literal, strictObject, string, number } from 'zod';

import { createChartSourceSchema, defineChartTheme } from '../../src';
import { defineChartMark, defineChartRecipe } from '../../src/_chart/contract';
import { resolveChartProviderRegistry } from '../../src/_chart/providers';
import { resolveChartContent, resolveChartPresentation } from '../../src/_chart/resolve';

const sourceSchema = createChartSourceSchema(
  'point',
  strictObject({
    chartType: literal('demo'),
    encodings: strictObject({ x: string(), y: string() }),
    marks: strictObject({ kind: literal('annotation') })
      .array()
      .optional(),
  }),
);

const recipe = defineChartRecipe({
  chartType: 'demo',
  encodingSlots: ['x', 'y'],
  schema: sourceSchema,
  consumes: { encodings: ['x', 'y'], properties: [] },
  marks: [
    {
      definition: defineChartMark({
        kind: 'annotation',
        schema: strictObject({ kind: literal('annotation') }),
        resolve: () => ({ marks: [{ type: 'point', id: 'annotation', encodings: { position: { x: { value: 0 } } } }] }),
      }),
      inherit: {},
    },
  ],
  resolveEncodings: context => ({
    encodings: context.encodings,
    transform: [],
    scales: [],
    positionScales: {},
    removedRecipeScales: new Set<string>(),
  }),
  resolve: () => ({
    scaffold: {
      scales: [],
      spatial: { coordinate: { type: 'cartesian2D' }, replaceable: true },
      guides: { value: [], replaceable: true },
    },
    semanticMarks: [
      { kind: 'demo', plotMarks: [{ type: 'point', id: 'semantic', encodings: { position: { x: { value: 0 } } } }] },
    ],
  }),
});

const source = sourceSchema.parse({
  namespace: 'chart',
  type: 'point',
  data: { reference: 'rows' },
  presentation: { title: { text: 'Revenue' } },
  defaultChart: { presentation: { title: { style: { textColor: '#123456' }, layout: { textAlign: 'middle' } } } },
  recipe: { chartType: 'demo', encodings: { x: 'x', y: 'y' } },
});

const resolve = (input = source) => {
  const registry = resolveChartProviderRegistry([
    {
      family: 'point',
      recipe,
      chartThemeDefinitions: [
        defineChartTheme({
          name: 'clean',
          defaults: { layout: { gap: 8 } },
          defaultPlot: { palette: { series: ['#0f766e'] } },
        }),
      ],
    },
  ]);
  const content = resolveChartContent(input, {
    theme: { ...DEFAULT_CANONICAL_THEME, name: 'clean' },
    recipe,
    chartThemeDefinitions: [registry.themes.get('clean')!],
    runtime: registry.runtime,
  });
  return { ...content, presentation: resolveChartPresentation(input, content.plot, content.theme.defaults) };
};

describe('Chart 解析', () => {
  it('向 Plot 透明传递分组执行策略', () => {
    const input = sourceSchema.parse({
      ...source,
      dataExecution: { root: { mode: 'hybrid', external: 'sql' }, marks: { mode: 'builtin' } },
    });
    expect(resolve(input).plot.dataExecution).toEqual(input.dataExecution);
  });
  it('仅将 Definition 和 Source 默认应用于现有的演示槽位', () => {
    const result = resolve();

    expect(result.theme.defaults.layout?.gap).toBe(8);
    expect(result.presentation.surface.background).toEqual({ fill: '#FFFFFF' });
    expect(result.presentation.surface.child).toMatchObject({ type: 'flexLayout' });
    expect(result.plot.defaultPlot).toEqual({ palette: { series: ['#0f766e'] } });
  });

  it('在 defaultChart 之后使用显式 Source 值并保留编写标记', () => {
    const result = resolve(
      sourceSchema.parse({
        ...source,
        background: { fill: '#f8fafc' },
        presentation: { title: { text: 'Revenue', style: { textColor: '#abcdef' } } },
        recipe: { ...source.recipe, marks: [{ kind: 'annotation' }] },
      }),
    );

    expect(result.presentation.surface.background).toEqual({ fill: '#f8fafc' });
    expect(result.plot.marks.map(mark => mark.id)).toEqual(['semantic', 'annotation']);
  });

  it('保持 plotExtension 辅助线替换独立于配方辅助线默认值', () => {
    const result = resolve(
      sourceSchema.parse({ ...source, plotExtension: { guides: [{ type: 'axis', dimension: 'x' }] } }),
    );

    expect(result.plot.guides).toEqual([{ type: 'axis', dimension: 'x' }]);
  });

  it('自定义 recipe 回调失败时保留原异常和阶段', () => {
    const cause = new Error('callback failed');
    const failingRecipe = {
      ...recipe,
      resolve: () => {
        throw cause;
      },
    };
    const registry = resolveChartProviderRegistry([
      { family: 'point', recipe: failingRecipe, chartThemeDefinitions: [] },
    ]);
    expect(() =>
      resolveChartContent(source, {
        theme: DEFAULT_CANONICAL_THEME,
        recipe: failingRecipe,
        chartThemeDefinitions: [],
        runtime: registry.runtime,
      }),
    ).toThrow(expect.objectContaining({ cause, details: { chartType: 'demo', stage: 'resolve' } }));
  });

  it('Chart 写回坐标 Source 时不物化自定义字段转换', () => {
    const registry = resolveChartProviderRegistry([{ family: 'point', recipe, chartThemeDefinitions: [] }]);
    const cartesian = registry.runtime.coordinates.get('cartesian2D')!;
    const schema = strictObject({ type: literal('offset'), height: number().transform(v => v + 10) });
    const coordinates = resolveCoordinateRegistry([{ ...cartesian, schema }]);
    const coordinate = { type: 'offset', height: 20 };
    const result = resolveChartContent(sourceSchema.parse({ ...source, coordinate }), {
      theme: DEFAULT_CANONICAL_THEME,
      recipe,
      chartThemeDefinitions: [],
      runtime: { ...registry.runtime, coordinates },
    });
    expect(result.plot.coordinate).toEqual(coordinate);
    expect(schema.parse(JSON.parse(JSON.stringify(result.plot.coordinate)))).toEqual({ type: 'offset', height: 30 });
  });

  it('分别定位追加 mark 的问题，保留原始 Plot issue 路径', () => {
    const mark = (view: string) => ({
      type: 'point',
      coordinateView: view,
      encodings: { position: { x: { value: 1 } } },
    });
    const invalid = sourceSchema.parse({ ...source, plotExtension: { marks: [mark('missing-a'), mark('missing-b')] } });
    expect(() => resolve(invalid)).toThrow(
      expect.objectContaining({
        details: expect.objectContaining({
          paths: [
            ['plotExtension', 'marks', 0, 'coordinateView'],
            ['plotExtension', 'marks', 1, 'coordinateView'],
          ],
        }),
        cause: expect.objectContaining({
          issues: [
            expect.objectContaining({ path: ['marks', 1, 'coordinateView'] }),
            expect.objectContaining({ path: ['marks', 2, 'coordinateView'] }),
          ],
        }),
      }),
    );
  });

  it('拒绝带有源路径的未使用的配方槽', () => {
    expect(() =>
      sourceSchema.parse({ ...source, recipe: { ...source.recipe, encodings: { x: 'x', y: 'y', extra: 'z' } } }),
    ).toThrow();
  });
});
