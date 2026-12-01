import type { CompositeCompileContext, ScenePrimitive, Transform } from '@retikz/core';
import {
  CompositeBaseSchema,
  defineComposite,
  LayoutAxisProposalKind,
  LayoutChildProbeKind,
  LayoutIntrinsicMode,
  naturalLayoutProposal,
} from '@retikz/core';
import { isPropertyPathEqual } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';
import { describe, expect, it } from 'vitest';
import { literal, number, strictObject, enum as zodEnum } from 'zod';

import type { IRTable, TableCompileArtifact } from '../../src';
import {
  compileTable,
  createTableCompositeDefinitions,
  RetikzTableError,
  RetikzTableErrorCode,
  TABLE_NAMESPACE,
  TableComposite,
  TableSchema,
} from '../../src';
import { resolveTableTransaction } from '../../src/pipeline/layout';
import { CLEAN_TABLE_DEFAULTS } from '../fixtures/clean-table-defaults';
import { compileTestResult } from '../helpers/compilation';

const tableArtifactsOf = (artifacts: ReturnType<typeof compileTable>['artifacts']): Array<TableCompileArtifact> =>
  artifacts.filter(
    (artifact): artifact is TableCompileArtifact =>
      artifact.namespace === TABLE_NAMESPACE && artifact.type === TableComposite.Table,
  );

/** 收集错误及其 cause 链，验证 transaction 包装没有丢失根错误 */
const errorChainOf = (error: unknown): Array<Error> => {
  const chain: Array<Error> = [];
  let current = error;

  while (current instanceof Error) {
    chain.push(current);
    current = current.cause;
  }

  return chain;
};

describe('Table 布局事务', () => {
  it('使用共享的 Retikz 错误契约作为阶段上下文', () => {
    const cause = new Error('intrinsic failed');
    const error = new RetikzTableError({
      code: RetikzTableErrorCode.TransactionStageFailed,
      message: 'table "orders": intrinsic Cell layout: Cell "total" at 2:3: intrinsic failed',
      details: {
        stage: 'intrinsic Cell layout',
        tableId: 'orders',
        cellId: 'total',
        rowIndex: 2,
        columnIndex: 3,
      },
      cause,
    });

    expect(error).toBeInstanceOf(RetikzError);
    expect(error).toMatchObject({
      name: 'RetikzTableError',
      code: RetikzTableErrorCode.TransactionStageFailed,
      cause,
      details: {
        stage: 'intrinsic Cell layout',
        tableId: 'orders',
        cellId: 'total',
        rowIndex: 2,
        columnIndex: 3,
      },
    });
  });

  it('解决跨度感知轨道并按规范顺序发布完整的 Cell 框', () => {
    const spec: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      defaultTable: CLEAN_TABLE_DEFAULTS,
      structure: {
        kind: 'manual',
        rows: [
          [
            {
              id: 'wide',
              value: 'wide',
              span: { columns: 2 },
              layout: { padding: { x: 2, y: 1 } },
            },
            null,
            { id: 'last', value: 'last' },
          ],
        ],
      },
      layout: {
        columnSize: { kind: 'fixed', value: 20 },
        rowSize: { kind: 'fixed', value: 12 },
        columnGap: 2,
      },
    };
    const result = compileTable(spec, {}, { theme: { mode: 'light' }, compile: { padding: 0 } });

    expect(result.manifest.allocationBounds).toEqual({ x: 0, y: 0, width: 64, height: 12 });
    expect(result.manifest.columns.map(column => [column.offset, column.size])).toEqual([
      [0, 20],
      [22, 20],
      [44, 20],
    ]);
    expect(result.manifest.cells.map(cell => [cell.cellId, cell.box, cell.contentBox])).toEqual([
      ['wide', { x: 0, y: 0, width: 42, height: 12 }, { x: 2, y: 1, width: 38, height: 10 }],
      ['last', { x: 44, y: 0, width: 20, height: 12 }, { x: 44, y: 0, width: 20, height: 12 }],
    ]);
  });

  it('在 Table 本地平移之前应用回放本地缩放，并将裁剪保留在变换之外', () => {
    const spec: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      defaultTable: CLEAN_TABLE_DEFAULTS,
      structure: {
        kind: 'manual',
        rows: [
          [
            {
              layout: { padding: 5, fit: 'contain', overflow: 'clip' },
              content: {
                type: 'node',
                id: 'probe-node',
                position: [10, 5],
                shape: 'rectangle',
                layout: { minimumSize: { width: 100, height: 20 }, padding: 0 },
              },
            },
          ],
        ],
      },
      layout: {
        columnSize: { kind: 'fixed', value: 60 },
        rowSize: { kind: 'fixed', value: 50 },
      },
    };
    const result = compileTable(
      spec,
      {},
      {
        theme: { mode: 'light' },
        compile: { padding: 0 },
      },
    );
    const cell = result.manifest.cells[0];
    const rectangles: Array<{ x: number; y: number; width: number; height: number }> = [];
    const visit = (
      primitives: ReadonlyArray<ScenePrimitive>,
      transforms: ReadonlyArray<Transform>,
      id?: string,
    ): void => {
      for (const primitive of primitives) {
        if (primitive.type === 'group') {
          visit(primitive.children, [...transforms, ...(primitive.transforms ?? [])], primitive.id ?? id);
        } else if (primitive.type === 'rect' && (primitive.id ?? id) === 'probe-node') {
          let x = primitive.x + primitive.width / 2,
            y = primitive.y + primitive.height / 2;
          let width = primitive.width,
            height = primitive.height;
          for (const transform of [...transforms].reverse()) {
            if (transform.kind === 'translate') {
              x += transform.x;
              y += transform.y;
            } else if (transform.kind === 'scale') {
              x *= transform.x;
              y *= transform.y ?? transform.x;
              width *= transform.x;
              height *= transform.y ?? transform.x;
            } else throw new Error('Unexpected rotation in table scaling fixture');
          }
          rectangles.push({ x, y, width, height });
        }
      }
    };
    visit(result.scene.primitives, []);

    expect(cell.sourceAllocationBounds).toEqual({ x: -40, y: -5, width: 100, height: 20 });
    expect(cell.contentBox).toEqual({ x: 5, y: 5, width: 50, height: 40 });
    expect(cell.contentAllocationBounds).toEqual({ x: 5, y: 20, width: 50, height: 10 });
    expect(cell.visualOverflowBounds).toEqual({ x: 5, y: 19.75, width: 50, height: 10.5 });
    expect(rectangles).toEqual([{ x: 30, y: 25, width: 50, height: 10 }]);
  });

  it('使用完整的有限范围提案作为选定的包装回放并发布其嵌套产物一次', () => {
    const calls: Array<CompositeCompileContext['proposal']> = [];
    const ProbeSchema = CompositeBaseSchema.extend({
      namespace: literal('fixture'),
      type: literal('probe'),
    });
    const ProbeArtifactSchema = strictObject({ mode: zodEnum(['natural', 'range']), maxWidth: number() });
    const probe = defineComposite({
      namespace: 'fixture',
      type: 'probe',
      schema: ProbeSchema,
      artifactSchema: ProbeArtifactSchema,
      compile: (_node, context) => {
        const maxWidth =
          context.proposal.x.kind === LayoutAxisProposalKind.Range && context.proposal.x.max !== undefined
            ? context.proposal.x.max
            : 100;
        calls.push(context.proposal);
        const mode = context.proposal.x.kind === LayoutAxisProposalKind.Range ? 'range' : 'natural';

        return {
          children: [
            {
              type: 'node',
              id: 'wrapped-node',
              position: [0, 0],
              shape: 'rectangle',
              minimumSize: { width: maxWidth, height: mode === 'range' ? 40 : 20 },
              padding: 0,
            },
          ],
          artifact: { mode, maxWidth },
        };
      },
    });
    const spec: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      defaultTable: CLEAN_TABLE_DEFAULTS,
      structure: {
        kind: 'manual',
        rows: [
          [
            {
              layout: { padding: 5, wrap: true },
              content: { namespace: 'fixture', type: 'probe' },
            },
          ],
        ],
      },
      layout: { columnSize: { kind: 'fixed', value: 60 }, rowSize: { kind: 'auto' } },
    };
    const result = compileTable(
      spec,
      {},
      {
        theme: { mode: 'light' },
        compile: { composites: [probe], padding: 0 },
      },
    );
    const probeArtifacts = result.artifacts.filter(artifact => artifact.namespace === 'fixture');

    expect(calls).toEqual([
      naturalLayoutProposal,
      {
        x: { kind: LayoutAxisProposalKind.Range, min: 0, max: 50 },
        y: { kind: LayoutAxisProposalKind.Intrinsic, mode: LayoutIntrinsicMode.Natural },
      },
    ]);
    expect(probeArtifacts).toHaveLength(1);
    expect(probeArtifacts[0]?.value).toEqual({ mode: 'range', maxWidth: 50 });
    expect(result.manifest.rows[0].size).toBe(50);
    expect(result.manifest.cells[0].sourceAllocationBounds.height).toBe(40);
    expect(result.manifest.cells[0].contentAllocationBounds.height).toBe(40);
  });

  it.each([
    ['exact', { kind: LayoutAxisProposalKind.Exact, value: 60 }],
    ['finite range', { kind: LayoutAxisProposalKind.Range, min: 10, max: 60 }],
  ] as const)('将显式父 %s 宽度映射到列解算器一次', (_kind, x) => {
    const OuterSchema = CompositeBaseSchema.extend({
      namespace: literal('fixture'),
      type: literal('outer'),
      table: TableSchema,
    });
    const outer = defineComposite({
      namespace: 'fixture',
      type: 'outer',
      schema: OuterSchema,
      compile: (node, context) => {
        const tableProbe = context.layoutChild(node.table, {
          x,
          y: { kind: LayoutAxisProposalKind.Intrinsic, mode: LayoutIntrinsicMode.Natural },
        });
        if (tableProbe.kind === LayoutChildProbeKind.Failed) return context.raise(tableProbe.failure);

        return { children: [context.replay(tableProbe.result)] };
      },
    });
    const nested: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      structure: { kind: 'manual', rows: [[null, null]] },
      layout: {
        columnSize: { kind: 'fraction' },
        rowSize: { kind: 'fixed', value: 10 },
        columnGap: 4,
      },
    };
    const result = compileTestResult(
      {
        type: 'scene',
        version: 1,
        children: [{ namespace: 'fixture', type: 'outer', table: nested }],
      },
      { composites: [...createTableCompositeDefinitions({}), outer], padding: 0 },
    );
    const tableArtifact = result.artifacts.at(0);

    expect(tableArtifact?.value.allocationBounds).toEqual({ x: 0, y: 0, width: 60, height: 10 });
    expect(tableArtifact?.value.columns.map(column => column.size)).toEqual([28, 28]);
  });

  it.each([
    ['minimum', { kind: LayoutAxisProposalKind.Intrinsic, mode: LayoutIntrinsicMode.Minimum }, 20],
    ['natural', { kind: LayoutAxisProposalKind.Intrinsic, mode: LayoutIntrinsicMode.Natural }, 20],
    ['unbounded range', { kind: LayoutAxisProposalKind.Range, min: 0 }, 20],
    ['explicit exact zero', { kind: LayoutAxisProposalKind.Exact, value: 0 }, 0],
  ] as const)('映射父 %s，而不发明或删除列限制', (_kind, x, expectedWidth) => {
    const OuterSchema = CompositeBaseSchema.extend({
      namespace: literal('fixture'),
      type: literal('limit-observer'),
      table: TableSchema,
    });
    const outer = defineComposite({
      namespace: 'fixture',
      type: 'limit-observer',
      schema: OuterSchema,
      compile: (node, context) => {
        const tableProbe = context.layoutChild(node.table, {
          x,
          y: { kind: LayoutAxisProposalKind.Intrinsic, mode: LayoutIntrinsicMode.Natural },
        });
        if (tableProbe.kind === LayoutChildProbeKind.Failed) return context.raise(tableProbe.failure);

        return { children: [context.replay(tableProbe.result)] };
      },
    });
    const nested: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      structure: {
        kind: 'manual',
        rows: [
          [
            {
              content: {
                type: 'node',
                position: [0, 0],
                layout: { minimumSize: 20, padding: 0 },
              },
            },
          ],
        ],
      },
      layout: {
        columnSize: { kind: 'fraction' },
        rowSize: { kind: 'fixed', value: 10 },
      },
    };
    const result = compileTestResult(
      {
        type: 'scene',
        version: 1,
        children: [{ namespace: 'fixture', type: 'limit-observer', table: nested }],
      },
      { composites: [...createTableCompositeDefinitions({}), outer], padding: 0 },
    );
    const tableArtifact = result.artifacts.at(0);

    expect(tableArtifact?.value.allocationBounds.width).toBe(expectedWidth);
  });

  it('保留零大小剪裁的 Cell 标识，同时忽略其选定的回放', () => {
    const spec: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      defaultTable: CLEAN_TABLE_DEFAULTS,
      structure: {
        kind: 'manual',
        rows: [
          [
            {
              id: 'zero',
              layout: { overflow: 'clip' },
              content: {
                type: 'node',
                id: 'discarded',
                position: [0, 0],
                layout: { minimumSize: 20, padding: 0 },
              },
            },
          ],
        ],
      },
      layout: {
        columnSize: { kind: 'fixed', value: 0 },
        rowSize: { kind: 'fixed', value: 0 },
      },
    };
    const result = compileTable(spec, {}, { compile: { padding: 0 } });

    expect(result.manifest.cells[0]).toMatchObject({
      cellId: 'zero',
      box: { x: 0, y: 0, width: 0, height: 0 },
      contentBox: { x: 0, y: 0, width: 0, height: 0 },
      visualOverflowBounds: { x: 0, y: 0, width: 0, height: 0 },
    });
    expect(result.manifest.visualOverflowBounds).toEqual({ x: 0, y: 0, width: 0, height: 0 });
    expect(JSON.stringify(result.scene.primitives)).not.toContain('discarded');
  });

  it('当嵌套 Table 重用相同的公共 id 时，选择规范根清单', () => {
    const nested: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      id: 'same',
      structure: { kind: 'manual', rows: [[null]] },
      layout: {
        columnSize: { kind: 'fixed', value: 10 },
        rowSize: { kind: 'fixed', value: 8 },
      },
    };
    const root: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      id: 'same',
      structure: {
        kind: 'manual',
        rows: [[{ id: 'nested-cell', content: nested }]],
      },
      layout: {
        columnSize: { kind: 'fixed', value: 50 },
        rowSize: { kind: 'fixed', value: 30 },
      },
    };
    const result = compileTable(root, {}, { compile: { padding: 0 } });
    const artifacts = tableArtifactsOf(result.artifacts);

    expect(artifacts).toHaveLength(2);
    expect(artifacts.map(artifact => artifact.occurrence)).not.toEqual([
      artifacts[0].occurrence,
      artifacts[0].occurrence,
    ]);
    expect(result.manifest).toBe(
      artifacts.find(
        artifact =>
          isPropertyPathEqual(artifact.occurrence.sourcePath, ['children', 0]) &&
          artifact.occurrence.expansionPath.length === 0,
      )?.value,
    );
    expect(result.manifest.allocationBounds).toEqual({ x: 0, y: 0, width: 50, height: 30 });
    expect(result.manifest.cells[0].cellId).toBe('nested-cell');
  });

  it('当祖先丢弃 Table 探测时，保留致命的嵌套 Cell 契约错误', () => {
    const malformed = defineComposite({
      namespace: 'fixture',
      type: 'malformed-cell-output',
      schema: CompositeBaseSchema.extend({
        namespace: literal('fixture'),
        type: literal('malformed-cell-output'),
      }),
      compile: () => ({ children: [{ type: 'bogus' } as never] }),
    });
    const OuterSchema = CompositeBaseSchema.extend({
      namespace: literal('fixture'),
      type: literal('discard-table-probe'),
      table: TableSchema,
    });
    const outer = defineComposite({
      namespace: 'fixture',
      type: 'discard-table-probe',
      schema: OuterSchema,
      compile: (node, context) => {
        context.layoutChild(node.table, naturalLayoutProposal);
        return { children: [] };
      },
    });
    const table: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      structure: {
        kind: 'manual',
        rows: [[{ content: { namespace: 'fixture', type: 'malformed-cell-output' } }]],
      },
    };

    expect(() =>
      compileTestResult(
        {
          version: 1,
          type: 'scene',
          children: [{ namespace: 'fixture', type: 'discard-table-probe', table }],
        },
        { composites: [malformed, ...createTableCompositeDefinitions({}), outer] },
      ),
    ).toThrow(/malformed-cell-output.*invalid output child.*index 0/i);
  });

  it('将固有的 Cell 布局故障与 Table 和 Cell 相关联，同时保留原因', () => {
    const rootCause = new Error('fixture intrinsic failure');
    const FailingSchema = CompositeBaseSchema.extend({
      namespace: literal('fixture'),
      type: literal('intrinsic-failure'),
    });
    const failing = defineComposite({
      namespace: 'fixture',
      type: 'intrinsic-failure',
      schema: FailingSchema,
      compile: () => {
        throw rootCause;
      },
    });
    const spec: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      id: 'orders',
      defaultTable: CLEAN_TABLE_DEFAULTS,
      structure: {
        kind: 'manual',
        rows: [[{ id: 'total', content: { namespace: 'fixture', type: 'intrinsic-failure' } }]],
      },
    };

    let thrown: unknown;

    try {
      compileTable(spec, {}, { theme: { mode: 'light' }, compile: { composites: [failing] } });
    } catch (error) {
      thrown = error;
    }

    const chain = errorChainOf(thrown);
    const message = thrown instanceof Error ? thrown.message : '';

    expect(
      chain.some(
        error =>
          error.message.includes('intrinsic Cell layout') &&
          error.message.includes('table "orders"') &&
          error.message.includes('Cell "total"'),
      ),
    ).toBe(true);
    expect(chain).toContain(rootCause);
    expect(chain.some(error => error.message.includes('children[0]'))).toBe(true);
    expect(message.match(/Layout child provider/g)).toHaveLength(1);
    expect(message).toContain("Layout child provider 'fixture.intrinsic-failure'");
    expect(message).not.toContain("Layout child provider 'table.table'");
  });

  it('通过规范地址定位匿名内在 Cell 布局失败', () => {
    const failing = defineComposite({
      namespace: 'fixture',
      type: 'anonymous-intrinsic-failure',
      schema: CompositeBaseSchema.extend({
        namespace: literal('fixture'),
        type: literal('anonymous-intrinsic-failure'),
      }),
      compile: () => {
        throw new Error('anonymous intrinsic failure');
      },
    });
    const spec: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      structure: {
        kind: 'manual',
        rows: [[null, { content: { namespace: 'fixture', type: 'anonymous-intrinsic-failure' } }]],
      },
    };

    expect(() => compileTable(spec, {}, { theme: { mode: 'light' }, compile: { composites: [failing] } })).toThrow(
      /intrinsic Cell layout: Cell 0:1:.*anonymous intrinsic failure/,
    );
  });

  it('当外部解算器引发失败的 Table 探测时，保留一个叶失败包络', () => {
    const rootCause = new Error('fixture nested Table failure');
    const failing = defineComposite({
      namespace: 'fixture',
      type: 'nested-table-failure',
      schema: CompositeBaseSchema.extend({
        namespace: literal('fixture'),
        type: literal('nested-table-failure'),
      }),
      compile: () => {
        throw rootCause;
      },
    });
    const table: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      id: 'orders',
      defaultTable: CLEAN_TABLE_DEFAULTS,
      structure: {
        kind: 'manual',
        rows: [[{ id: 'total', content: { namespace: 'fixture', type: 'nested-table-failure' } }]],
      },
    };
    const outer = defineComposite({
      namespace: 'fixture',
      type: 'nested-table-failure-outer',
      schema: CompositeBaseSchema.extend({
        namespace: literal('fixture'),
        type: literal('nested-table-failure-outer'),
        table: TableSchema,
      }),
      compile: (node, context) => {
        const probe = context.layoutChild(node.table, naturalLayoutProposal);
        if (probe.kind === LayoutChildProbeKind.Failed) return context.raise(probe.failure);
        return { children: [context.replay(probe.result)] };
      },
    });

    let thrown: unknown;

    try {
      compileTestResult(
        {
          version: 1,
          type: 'scene',
          children: [{ namespace: 'fixture', type: 'nested-table-failure-outer', table }],
        },
        { composites: [failing, ...createTableCompositeDefinitions({}), outer] },
      );
    } catch (error) {
      thrown = error;
    }

    const message = thrown instanceof Error ? thrown.message : '';

    expect(message.match(/Layout child provider/g)).toHaveLength(1);
    expect(message).toContain("Layout child provider 'fixture.nested-table-failure'");
    expect(message).not.toContain("Layout child provider 'table.table'");
    expect(errorChainOf(thrown)).toContain(rootCause);
  });

  it('将受约束的 Cell 布局失败与 Table 和 Cell 相关联，同时保留原因', () => {
    const rootCause = new Error('fixture constrained failure');
    const FailingSchema = CompositeBaseSchema.extend({
      namespace: literal('fixture'),
      type: literal('constrained-failure'),
    });
    const failing = defineComposite({
      namespace: 'fixture',
      type: 'constrained-failure',
      schema: FailingSchema,
      compile: (_node, context) => {
        if (context.proposal.x.kind === LayoutAxisProposalKind.Range) throw rootCause;

        return {
          children: [
            {
              type: 'node',
              position: [0, 0],
              minimumSize: { width: 80, height: 20 },
              padding: 0,
            },
          ],
        };
      },
    });
    const spec: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      id: 'orders',
      defaultTable: CLEAN_TABLE_DEFAULTS,
      structure: {
        kind: 'manual',
        rows: [
          [{ id: 'total', layout: { wrap: true }, content: { namespace: 'fixture', type: 'constrained-failure' } }],
        ],
      },
      layout: { columnSize: { kind: 'fixed', value: 40 } },
    };

    let thrown: unknown;

    try {
      compileTable(spec, {}, { theme: { mode: 'light' }, compile: { composites: [failing] } });
    } catch (error) {
      thrown = error;
    }

    const chain = errorChainOf(thrown);

    expect(
      chain.some(
        error =>
          error.message.includes('constrained Cell layout') &&
          error.message.includes('table "orders"') &&
          error.message.includes('Cell "total"'),
      ),
    ).toBe(true);
    expect(chain).toContain(rootCause);
    expect(chain.some(error => error.message.includes('children[0]'))).toBe(true);
  });

  it('通过规范地址定位匿名约束的 Cell 布局失败', () => {
    const failing = defineComposite({
      namespace: 'fixture',
      type: 'anonymous-constrained-failure',
      schema: CompositeBaseSchema.extend({
        namespace: literal('fixture'),
        type: literal('anonymous-constrained-failure'),
      }),
      compile: (_node, context) => {
        if (context.proposal.x.kind === LayoutAxisProposalKind.Range) {
          throw new Error('anonymous constrained failure');
        }

        return {
          children: [
            {
              type: 'node',
              position: [0, 0],
              minimumSize: { width: 80, height: 20 },
              padding: 0,
            },
          ],
        };
      },
    });
    const spec: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      defaultTable: CLEAN_TABLE_DEFAULTS,
      structure: {
        kind: 'manual',
        rows: [[{ layout: { wrap: true }, content: { namespace: 'fixture', type: 'anonymous-constrained-failure' } }]],
      },
      layout: { columnSize: { kind: 'fixed', value: 40 } },
    };

    expect(() => compileTable(spec, {}, { theme: { mode: 'light' }, compile: { composites: [failing] } })).toThrow(
      /constrained Cell layout: Cell 0:0:.*anonymous constrained failure/,
    );
  });

  it('将边框 Scope 布局失败与 Table 关联起来，同时保留原因', () => {
    const rootCause = new Error('fixture border failure');
    const spec: IRTable = {
      namespace: TABLE_NAMESPACE,
      type: TableComposite.Table,
      id: 'orders',
      structure: { kind: 'manual', rows: [['border fixture']] },
      layout: {
        columnSize: { kind: 'fixed', value: 40 },
        rowSize: { kind: 'fixed', value: 20 },
        borders: { outer: { top: { kind: 'line' } } },
      },
    };
    const failing = defineComposite({
      namespace: 'fixture',
      type: 'border-failure',
      schema: CompositeBaseSchema.extend({
        namespace: literal('fixture'),
        type: literal('border-failure'),
      }),
      compile: () => {
        throw rootCause;
      },
    });
    let borderLayoutCalls = 0;
    let raisedFailure: unknown;
    let expectedFailure: unknown;
    const harness = defineComposite({
      namespace: 'fixture',
      type: 'border-harness',
      schema: CompositeBaseSchema.extend({
        namespace: literal('fixture'),
        type: literal('border-harness'),
      }),
      compile: (_node, context) => {
        const failedProbe = context.layoutChild(
          { namespace: 'fixture', type: 'border-failure' },
          naturalLayoutProposal,
        );
        if (failedProbe.kind === LayoutChildProbeKind.Resolved) {
          throw new Error('expected a real failed Border fixture probe');
        }

        expectedFailure = failedProbe.failure;
        const tableContext: CompositeCompileContext = {
          ...context,
          layoutChild: (child, proposal) => {
            if (
              !('type' in child) ||
              child.type !== 'scope' ||
              Reflect.get(child.meta ?? {}, 'role') !== 'tableBorders'
            ) {
              return context.layoutChild(child, proposal);
            }

            borderLayoutCalls += 1;

            expect(proposal).toEqual(naturalLayoutProposal);

            return failedProbe;
          },
          raise: failure => {
            raisedFailure = failure;
            return context.raise(failure);
          },
        };
        resolveTableTransaction(spec, {}, {}, tableContext);

        return { children: [] };
      },
    });

    let thrown: unknown;

    try {
      compileTestResult(
        {
          version: 1,
          type: 'scene',
          children: [{ namespace: 'fixture', type: 'border-harness' }],
        },
        { composites: [failing, harness] },
      );
    } catch (error) {
      thrown = error;
    }

    const chain = errorChainOf(thrown);

    expect(
      chain.some(error => error.message.includes('Border Scope layout') && error.message.includes('table "orders"')),
    ).toBe(true);
    expect(chain).toContain(rootCause);
    expect(borderLayoutCalls).toBe(1);
    expect(raisedFailure).toBe(expectedFailure);
  });
});
