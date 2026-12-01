import { CompositeBaseSchema, defineComposite, defineTheme } from '@retikz/core';
import type { InputCellPresentation } from '@retikz/table';
import {
  defineCellFormatter,
  TableSchema,
  defineCellPresentation,
  defineCellVisualScale,
  defineTableTheme,
} from '@retikz/table';
import { describe, expect, it } from 'vitest';
import { literal, strictObject, string } from 'zod';

import { detailTable, manualTable, renderTable } from '../../src';

const cleanCoreTheme = defineTheme({
  name: 'clean',
  resolve: () => ({
    categorical: ['#112233'],
  }),
});

const cleanTableTheme = defineTableTheme({
  name: 'clean',
  resolve: () => ({
    defaults: {
      defaultAppearance: {
        body: { background: { fill: 'none' }, content: { defaults: { style: { color: 'currentColor' } } } },
        columnHeader: { background: { fill: 'none' }, content: { defaults: { style: { color: 'currentColor' } } } },
      },
      layout: { borders: { horizontal: { kind: 'none' } } },
    },
  }),
});

describe('renderTable', () => {
  it('在 SSR 中渲染没有数据的匿名手动规格和带有运行时数据的详细规格', () => {
    const manual = manualTable({
      rows: [['Ada']],
    });
    const detail = detailTable({
      dataRef: 'people',
      header: false,
      columns: [{ id: 'name', field: 'name' }],
    });

    expect(typeof window).toBe('undefined');
    expect(renderTable(manual)).toContain('Ada');
    expect(renderTable(manual, { artifacts: true }).manifest.cells[0].source).toEqual({
      kind: 'manual',
      row: 0,
      column: 0,
    });
    expect(renderTable(detail, { datasets: { people: [{ name: 'Grace' }] } })).toContain('Grace');
  });

  it('仅在请求时返回清单产物，并将输出大小保持在 Table 几何之外', () => {
    const spec = manualTable({
      rows: [
        [null, null],
        [null, null],
      ],
    });
    const plain = renderTable(spec, { output: { width: 640, height: 480 } });
    const artifact = renderTable(spec, { artifacts: true, output: { width: 320, height: 240 } });

    expect(typeof plain).toBe('string');
    expect(plain).toContain('width="640"');
    expect(plain).toContain('height="480"');
    expect(artifact.svg).toContain('width="320"');
    expect(artifact.svg).toContain('height="240"');
    expect(artifact.manifest.allocationBounds).toEqual({ x: 0, y: 0, width: 240, height: 64 });
  });

  it('通过 SSR 中的共享下沉选项传递格式化程序定义', () => {
    const prefix = defineCellFormatter({
      name: 'prefix',
      optionsSchema: strictObject({ prefix: string() }),
      format: ({ value }, options) => `${options.prefix}${String(value)}`,
    });
    const spec = manualTable({
      rows: [[{ value: 7, formatter: { name: 'prefix', options: { prefix: '#' } } }]],
    });

    expect(renderTable(spec, { lowerOptions: { formatterDefinitions: [prefix] } })).toContain('#7');
  });

  it('在 Vanilla SSR 产物中保留 Core 主题、Table 默认值、编码和自定义视觉比例', () => {
    const visualScale = defineCellVisualScale({
      name: 'vanilla-palette',
      optionsSchema: strictObject({}),
      resolve: (_options, _values, context) => ({
        of: () => context.categoricalColors?.[0] ?? '#000000',
        legendForm: 'swatch',
        domain: [1],
        range: [context.categoricalColors?.[0] ?? '#000000'],
      }),
    });
    const spec = manualTable({
      id: 'table',
      rows: [[1]],
      defaultVisual: { categorical: ['#123456'] },
      encodings: [
        {
          id: 'palette',
          selector: { locations: ['body'] },
          channel: 'backgroundFill',
          scale: { name: 'vanilla-palette' },
          legend: { title: 'Palette' },
        },
      ],
    });
    const result = renderTable(spec, {
      artifacts: true,
      theme: { name: 'clean', mode: 'dark' },
      compile: { themeDefinitions: [cleanCoreTheme] },
      lowerOptions: { tableThemeDefinitions: [cleanTableTheme], visualScaleDefinitions: [visualScale] },
    });

    expect(result.svg).toContain('#123456');
    expect(result.manifest).toMatchObject({
      style: { name: 'clean', themeMode: 'dark' },
      encodings: [{ id: 'palette', scaleName: 'vanilla-palette', cellIndices: [0] }],
      legendDescriptors: [
        {
          encodingId: 'palette',
          channel: 'backgroundFill',
          scaleName: 'vanilla-palette',
          title: 'Palette',
          form: 'swatch',
          domain: [1],
          range: ['#123456'],
        },
      ],
      cells: [{ appearance: { background: { fill: '#123456' } }, encodingIds: ['palette'] }],
    });
  });

  it('保持灯光基线与 SSR 中的显式干净不同', () => {
    const baseline = renderTable(manualTable({ rows: [['Ada']] }), { artifacts: true });
    const clean = renderTable(manualTable({ rows: [['Ada']] }), {
      artifacts: true,
      theme: { name: 'clean', mode: 'light' },
      compile: { themeDefinitions: [cleanCoreTheme] },
      lowerOptions: { tableThemeDefinitions: [cleanTableTheme] },
    });

    expect(baseline.manifest).toMatchObject({
      style: { themeMode: 'light' },
      cells: [
        { appearance: { background: { fill: '#ffffff' }, content: { defaults: { style: { color: '#18181b' } } } } },
      ],
    });
    expect(clean.manifest).toMatchObject({
      style: { name: 'clean', themeMode: 'light' },
      cells: [
        {
          appearance: {
            background: { fill: 'none' },
            content: { defaults: { style: { color: 'currentColor' } } },
          },
        },
      ],
      borders: [],
    });
  });

  it('通过 Vanilla SSR 呈现无效的自定义 Legend 解析结果诊断', () => {
    const invalid = defineCellVisualScale({
      name: 'vanilla-invalid-legend',
      optionsSchema: strictObject({}),
      resolve: () => ({
        of: () => 'red',
        legendForm: 'ramp',
        domain: [1],
        range: ['red'],
      }),
    });
    const spec = manualTable({
      id: 'invalid-legend',
      rows: [[1]],
      encodings: [
        {
          id: 'invalid',
          selector: { locations: ['body'] },
          channel: 'backgroundFill',
          scale: { name: 'vanilla-invalid-legend' },
          legend: {},
        },
      ],
    });

    expect(() => renderTable(spec, { lowerOptions: { visualScaleDefinitions: [invalid] } })).toThrow(
      /ramp requires two/i,
    );
  });

  it('通过 SSR 传递新的 Presentation ABI 和语义边框外观', () => {
    const observed: Array<InputCellPresentation> = [];
    const inspect = defineCellPresentation({
      name: 'inspect-appearance',
      optionsSchema: strictObject({}),
      present: input => {
        observed.push(input);
        return {
          type: 'node',
          position: [0, 0],
          text: `${input.context.cellId}:${String(input.rawValue)}>${String(input.value)}`,
        };
      },
    });
    const spec = manualTable({
      rows: [
        [
          { id: 'plain', value: 1, presentation: { name: 'inspect-appearance' } },
          {
            id: 'bordered',
            value: 2,
            presentation: { name: 'inspect-appearance' },
            layout: { borders: { bottom: { kind: 'line', stroke: '#2563eb', width: 2 } } },
          },
        ],
      ],
    });
    const result = renderTable(spec, {
      artifacts: true,
      lowerOptions: { presentationDefinitions: [inspect] },
    });

    expect(result.svg).toContain('plain:1&gt;1');
    expect(result.svg).toContain('bordered:2&gt;2');
    expect(observed).toMatchObject([
      {
        rawValue: 1,
        value: 1,
        context: { cellId: 'plain', rowIndex: 0, columnIndex: 0 },
        appearance: {},
      },
      {
        rawValue: 2,
        value: 2,
        context: { cellId: 'bordered', rowIndex: 0, columnIndex: 1 },
        appearance: { borders: { bottom: { kind: 'line', stroke: '#2563eb', width: 2 } } },
      },
    ]);
    expect(result.manifest.borders).toContainEqual(
      expect.objectContaining({ style: expect.objectContaining({ stroke: '#2563eb', width: 2 }) }),
    );
  });

  it('通过简单编写将有序根规则传递到 SSR', () => {
    const observed: Array<InputCellPresentation> = [];
    const inspect = defineCellPresentation({
      name: 'rule-inspect',
      optionsSchema: strictObject({}),
      present: input => {
        observed.push(input);
        return { type: 'node', position: [0, 0], text: String(input.value) };
      },
    });
    const spec = manualTable({
      rows: [[{ id: 'ruled', value: 2 }]],
      rules: [
        {
          selector: { cellIds: ['ruled'], value: { kind: 'compare', operator: 'gt', value: 1 } },
          formatter: { name: 'number', options: { specifier: '.1f' } },
          presentation: { name: 'rule-inspect' },
          appearance: {
            background: { fill: '#f3f4f6' },
            borders: { bottom: { kind: 'line', stroke: '#2563eb', width: 2 } },
          },
        },
      ],
    });
    const result = renderTable(spec, {
      artifacts: true,
      lowerOptions: { presentationDefinitions: [inspect] },
    });

    expect(result.svg).toContain('2.0');
    expect(observed).toMatchObject([
      {
        rawValue: 2,
        value: '2.0',
        context: { cellId: 'ruled' },
        appearance: {
          background: { fill: '#f3f4f6' },
          borders: { bottom: { kind: 'line', stroke: '#2563eb', width: 2 } },
        },
      },
    ]);
    expect(result.manifest.borders).toContainEqual(
      expect.objectContaining({ style: expect.objectContaining({ stroke: '#2563eb', width: 2 }) }),
    );
  });

  it('在 Vanilla SSR 中保留共享内容重写诊断', () => {
    const spec = manualTable({
      rows: [[{ id: 'direct', content: { type: 'node', position: [0, 0], text: 'direct' } }]],
      rules: [{ selector: { cellIds: ['direct'] }, formatter: { name: 'identity' } }],
    });

    expect(() => renderTable(spec)).toThrow(/rule 0.*direct.*formatter/i);
  });

  it('编译时接受 Core 选项', () => {
    const spec = manualTable({ rows: [[null]] });

    expect(renderTable(spec, { compile: { padding: 0 }, animation: { enabled: false } })).toContain('<svg');
  });

  it('通过 compile.composites 在相同的 SSR 结果中编译嵌套的第 2 层内容', () => {
    const badgeSchema = CompositeBaseSchema.extend({
      namespace: literal('fixture'),
      type: literal('badge'),
      label: string(),
    });
    const badge = defineComposite({
      namespace: 'fixture',
      type: 'badge',
      schema: badgeSchema,
      compile: node => ({ children: [{ type: 'node', position: [0, 0], text: node.label }] }),
    });
    const spec = manualTable({
      rows: [[{ content: { namespace: 'fixture', type: 'badge', label: 'Nested' } }]],
    });

    expect(renderTable(spec, { compile: { composites: [badge] } })).toContain('Nested');
  });
});

it('通过 Table Vanilla 传递类别定义，而不对行进行排序', () => {
  const spec = TableSchema.parse({
    namespace: 'table',
    type: 'table',
    data: { reference: 'rows', model: [{ name: 'value', type: 'categorical', order: 'custom' }] },
    structure: { kind: 'detail', columns: [{ id: 'value', field: 'value' }] },
  });
  const data = { rows: [{ value: '10.18' }, { value: '10.2' }] };
  expect(() => renderTable(spec, { datasets: data })).toThrow(/unknown order/);
  const svg = renderTable(spec, {
    datasets: data,
    lowerOptions: { fieldOrderDefinitions: [{ name: 'custom', compare: () => 0 }] },
  });
  expect(svg).toContain('10.18');
  expect(svg.indexOf('10.18')).toBeLessThan(svg.indexOf('10.2'));
});
