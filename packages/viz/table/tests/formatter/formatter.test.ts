import type { JsonObject } from '@retikz/foundation';
import { formatDefaultLocale } from 'd3-format';
import { describe, expect, it } from 'vitest';
import { strictObject, string } from 'zod';

import type { SemanticTableModel } from '../../src';
import {
  requireCellFormatterDefinition,
  defineCellFormatter,
  defineCellPresentation,
  resolveCellFormatterRegistry,
  TableCellLocation,
  TableCellPayloadKind,
  TableCellRole,
  TableCellSourceKind,
  TableRowKind,
} from '../../src';
import { presentTable } from '../../src/pipeline/presentation';
import { resolveTableStructure } from '../../src/pipeline/structure';
import { formatDefaultTable } from '../utils/stages';

const layout = {
  padding: { top: 0, right: 0, bottom: 0, left: 0 },
  horizontalAlign: 'center',
  verticalAlign: 'center',
  wrap: false,
  fit: 'none',
  overflow: 'visible',
} as const;

const modelOf = (value: string | number | boolean | null, formatter?: { name: string; options?: JsonObject }) =>
  ({
    rows: [{ id: 'row.0', index: 0, kind: TableRowKind.Body }],
    columns: [{ id: 'amount', index: 0, field: 'amount' }],
    cells: [
      {
        id: 'cell.0',
        rowId: 'row.0',
        columnId: 'amount',
        rowIndex: 0,
        columnIndex: 0,
        location: TableCellLocation.Body,
        roles: [TableCellRole.Data],
        payload: {
          kind: TableCellPayloadKind.Value,
          value,
          ...(formatter === undefined ? {} : { formatter }),
        },
        span: { rows: 1, columns: 1 },
        layout,
        source: {
          kind: TableCellSourceKind.Field,
          reference: 'sales',
          sourceIndex: 0,
          field: 'amount',
        },
      },
    ],
  }) satisfies SemanticTableModel;

describe('Cell 格式化程序注册表', () => {
  it('通过同一注册表调度内置定义和自定义定义', () => {
    const prefix = defineCellFormatter({
      name: 'prefix',
      optionsSchema: strictObject({ prefix: string() }),
      format: ({ value, context }, options) => `${options.prefix}${String(value)}@${context.cellId}`,
    });
    const registry = resolveCellFormatterRegistry([prefix]);

    expect(requireCellFormatterDefinition('identity', registry).name).toBe('identity');
    expect(requireCellFormatterDefinition('prefix', registry)).toBe(prefix);
    expect(() => requireCellFormatterDefinition('missing', registry)).toThrow(/not registered/i);
  });

  it('重复和内置冲突名称时会失败', () => {
    const formatterOf = (name: string) =>
      defineCellFormatter({
        name,
        optionsSchema: strictObject({}),
        format: ({ value }) => value,
      });
    const formatter = formatterOf('custom');

    expect(() => resolveCellFormatterRegistry([formatter, formatterOf('custom')])).toThrow(/duplicate.*custom/i);
    expect(() => resolveCellFormatterRegistry([formatterOf('identity')])).toThrow(/duplicate.*identity/i);
  });
});

describe('格式化的 Table 模型', () => {
  it('分离并递归冻结语义模型快照', () => {
    const model = modelOf('before');
    const formatted = formatDefaultTable(model);

    expect(formatted.semantic).not.toBe(model);
    expect(formatted.semantic.cells[0]).not.toBe(model.cells[0]);
    expect(Object.isFrozen(formatted.semantic)).toBe(true);
    expect(Object.isFrozen(formatted.semantic.cells)).toBe(true);
    expect(Object.isFrozen(formatted.semantic.cells[0].payload)).toBe(true);

    model.cells[0].payload.value = 'after';

    expect(formatted.semantic.cells[0].payload).toMatchObject({ kind: 'value', value: 'before' });
  });

  it.each(['plain', 42, true, false, null] as const)('使用恒等式而不更改标量 %j', value => {
    const formatted = formatDefaultTable(modelOf(value));

    expect(formatted.cells[0]).toEqual({
      kind: 'value',
      cellId: 'cell.0',
      rawValue: value,
      value,
      formatterName: 'identity',
    });
  });

  it('使用私有确定性区域设置格式化数字', () => {
    const before = formatDefaultTable(modelOf(-1234.5, { name: 'number', options: { specifier: '$,.2f' } }));

    try {
      formatDefaultLocale({
        decimal: ',',
        thousands: '.',
        grouping: [3],
        currency: ['€', ''],
        minus: '-',
        nan: 'not-a-number',
      });
      const after = formatDefaultTable(modelOf(-1234.5, { name: 'number', options: { specifier: '$,.2f' } }));

      expect(before.cells[0]).toMatchObject({ value: '−$1,234.50', formatterName: 'number' });
      expect(after.cells[0]).toEqual(before.cells[0]);
    } finally {
      formatDefaultLocale({
        decimal: '.',
        thousands: ',',
        grouping: [3],
        currency: ['$', ''],
        percent: '%',
        minus: '−',
        nan: 'NaN',
      });
    }
  });

  it('处理数字和布尔空标签，无需真值或数字强制', () => {
    expect(formatDefaultTable(modelOf(null, { name: 'number' })).cells[0]).toMatchObject({ value: null });
    expect(formatDefaultTable(modelOf(null, { name: 'number', options: { nullText: '' } })).cells[0]).toMatchObject({
      value: '',
    });
    expect(
      formatDefaultTable(modelOf(false, { name: 'boolean', options: { falseText: 'Unavailable' } })).cells[0],
    ).toMatchObject({ value: 'Unavailable' });
    expect(() => formatDefaultTable(modelOf('12.5', { name: 'number' }))).toThrow(
      /table: formatter "number" for cell "cell\.0"/i,
    );
    expect(() => formatDefaultTable(modelOf(1, { name: 'boolean' }))).toThrow(
      /table: formatter "boolean" for cell "cell\.0"/i,
    );
  });

  it('将不可变的规范上下文传递给自定义格式化程序并保护选项/输出', () => {
    let observed: unknown;
    const inspect = defineCellFormatter({
      name: 'inspect',
      optionsSchema: strictObject({ suffix: string().default('!') }),
      format: (input, options) => {
        observed = input.context;
        return `${String(input.value)}${options.suffix}`;
      },
    });
    const formatted = formatDefaultTable(modelOf('ok', { name: 'inspect' }), [inspect]);

    expect(formatted.cells[0]).toMatchObject({ rawValue: 'ok', value: 'ok!', formatterName: 'inspect' });
    expect(observed).toEqual({
      cellId: 'cell.0',
      rowId: 'row.0',
      columnId: 'amount',
      rowIndex: 0,
      columnIndex: 0,
      location: 'body',
      roles: ['data'],
      source: { kind: 'field', reference: 'sales', sourceIndex: 0, field: 'amount' },
    });
    expect(Object.isFrozen(observed)).toBe(true);
    expect(Object.isFrozen((observed as { roles: Array<string> }).roles)).toBe(true);

    const transformedOptions = defineCellFormatter({
      name: 'transformed-options',
      optionsSchema: strictObject({}).transform(() => ({ value: Number.NaN })),
      format: (_input, options) => (Number.isNaN(options.value) ? 'transformed' : 'unexpected'),
    });

    expect(
      formatDefaultTable(modelOf(1, { name: 'transformed-options' }), [transformedOptions]).cells[0],
    ).toMatchObject({ value: 'transformed' });

    const providerCause = new Error('provider failed');
    const thrown = defineCellFormatter({
      name: 'thrown',
      optionsSchema: strictObject({}),
      format: () => {
        throw providerCause;
      },
    });

    try {
      formatDefaultTable(modelOf(1, { name: 'thrown' }), [thrown]);
      throw new Error('expected formatter failure');
    } catch (error) {
      expect(error).toMatchObject({
        message: expect.stringMatching(/formatter "thrown".*cell "cell\.0"/i),
        cause: providerCause,
      });
    }
  });

  it('传递规范地址，而不为匿名 Cell 发明身份', () => {
    let observed: unknown;
    const inspect = defineCellFormatter({
      name: 'anonymous-inspect',
      optionsSchema: strictObject({}),
      format: input => {
        observed = input.context;
        return input.value;
      },
    });
    const semantic = resolveTableStructure({
      kind: 'manual',
      rows: [[{ value: 'ok', formatter: { name: 'anonymous-inspect' } }]],
    });

    const formatted = formatDefaultTable(semantic, [inspect]);

    expect(formatted.cells[0]).not.toHaveProperty('cellId');
    expect(observed).toEqual({
      rowIndex: 0,
      columnIndex: 0,
      location: 'body',
      roles: ['data'],
      source: { kind: 'manual', row: 0, column: 0 },
    });
  });

  it('独立于头部有效负载传播详细正文格式化程序', () => {
    const semantic = resolveTableStructure(
      {
        kind: 'detail',
        columns: [
          {
            id: 'amount',
            field: 'amount',
            formatter: { name: 'number', options: { specifier: ',.2f' } },
            header: { kind: 'value', value: 'Amount' },
          },
        ],
      },
      { data: { reference: 'sales' }, datasets: { sales: [{ amount: 1234.5 }] } },
    );
    const formatted = formatDefaultTable(semantic);

    expect(formatted.cells).toMatchObject([
      { kind: 'value', value: 'Amount', formatterName: 'identity' },
      { kind: 'value', rawValue: 1234.5, value: '1,234.50', formatterName: 'number' },
    ]);
  });

  it('将原始标量和格式化标量传递到表示 ABI 中', () => {
    const inspect = defineCellPresentation({
      name: 'inspect',
      optionsSchema: strictObject({}),
      present: ({ rawValue, value, context }) => ({
        type: 'node',
        position: [0, 0],
        text: `${String(rawValue)}>${String(value)}@${context.cellId}`,
      }),
    });
    const base = modelOf(12.5, { name: 'number', options: { specifier: '.2f' } });
    const semantic: SemanticTableModel = {
      ...base,
      cells: [
        {
          ...base.cells[0],
          payload: { ...base.cells[0].payload, presentation: { name: 'inspect' } },
        },
      ],
    };
    const presented = presentTable(formatDefaultTable(semantic), { presentationDefinitions: [inspect] });

    expect(presented.cells[0].content).toMatchObject({ text: '12.5>12.50@cell.0' });
  });

  it('保留内容单元格而无需格式化程序调度并冻结分离的输出', () => {
    const sourceContent = { type: 'node' as const, position: [0, 0] as [number, number], text: 'direct' };
    const model: SemanticTableModel = {
      ...modelOf('unused'),
      cells: [
        {
          ...modelOf('unused').cells[0],
          payload: { kind: TableCellPayloadKind.Content, content: sourceContent },
        },
      ],
    };
    const formatted = formatDefaultTable(model);

    expect(formatted.cells[0]).toEqual({ kind: 'content', cellId: 'cell.0', content: sourceContent });

    if (formatted.cells[0].kind !== TableCellPayloadKind.Content) throw new Error('expected content Cell');

    expect(formatted.cells[0].content).not.toBe(sourceContent);
    expect(Object.isFrozen(formatted)).toBe(true);
    expect(Object.isFrozen(formatted.cells)).toBe(true);
    expect(Object.isFrozen(formatted.cells[0])).toBe(true);
    expect(Object.isFrozen(sourceContent)).toBe(false);
  });
});
