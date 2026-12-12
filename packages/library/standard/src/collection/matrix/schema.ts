import { CompositeBaseSchema, NodeSchema, ScopePropsSchema } from '@retikz/core';
import type { IRScopeProps } from '@retikz/core';
import { JsonValueSchema, NonNegativeIntegerSchema } from '@retikz/foundation';
import { LayoutRowColumnGapSchema } from '@retikz/layout';
import { array, boolean, enum as zodEnum, literal, never, strictObject, string, union } from 'zod';
import type { input } from 'zod';

import { DataExpandSchema } from '../_cell/data';
import { CellSchema, CellDefaultSchema } from '../_cell/schema';
import type { IRCell } from '../_cell/schema';
import { CollectionIndexOptionsSchema } from '../_index';

/** 校验矩阵单条轴（行轴或列轴）的外侧索引配置，支持自动递增编号或自定义标签列表 */
export const MatrixAxisIndexSchema = CollectionIndexOptionsSchema;

/**
 * 校验矩阵的行索引与列索引显示配置
 * @description 为 `false` 时隐藏两轴索引，为 `true` 时同时启用两轴默认索引；传入对象时可独立控制行轴（`row`）与列轴（`column`），未指定的轴不显示
 * @default false
 */
export const MatrixIndexSchema = union([
  boolean(),
  strictObject({
    row: union([boolean(), MatrixAxisIndexSchema])
      .optional()
      .describe('Row labels on the left or right; omitted hides this axis.'),
    column: union([boolean(), MatrixAxisIndexSchema])
      .optional()
      .describe('Column labels above or below; omitted hides this axis.'),
  }),
])
  .default(false)
  .describe('False hides both axes; true enables both; objects configure axes independently.');

/** 校验矩阵的网格间距配置，支持统一数值或分别指定行间距与列间距（`gap` 默认为 `2`） */
export const MatrixLayoutSchema = strictObject({
  gap: LayoutRowColumnGapSchema.default(2).describe('Uniform or separate gaps between rows and columns.'),
});

/** 校验矩阵的骨架占位输入，支持按行列数（`rows`、`columns`）生成空白网格，或按二维文本数组（`labels`）填写格内符号，两种方式互斥 */
export const MatrixSkeletonSchema = union([
  strictObject({
    rows: NonNegativeIntegerSchema.describe('Number of rows, including zero.'),
    columns: NonNegativeIntegerSchema.describe('Number of columns, including zero.'),
    labels: never().optional().describe('Not accepted with explicit dimensions.'),
  }).superRefine((value, context) => {
    if (!Number.isSafeInteger(value.rows * value.columns))
      context.addIssue({ code: 'custom', path: ['columns'], message: 'The cell count must be a safe integer.' });
  }),
  strictObject({
    labels: array(array(string())).describe('Rectangular inside-cell text; empty strings have no content.'),
    rows: never().optional().describe('Derived from labels.'),
    columns: never().optional().describe('Derived from labels.'),
  }),
]);

const MatrixBaseSchema = CompositeBaseSchema.extend({
  namespace: literal('standard').describe('Standard composite namespace.'),
  type: literal('matrix').describe('Rectangular cell presentation.'),
  ...ScopePropsSchema.shape,
  label: NodeSchema.shape.label,
  index: MatrixIndexSchema,
  cellIdMode: zodEnum(['explicit', 'index'])
    .default('explicit')
    .describe('Explicit cell ids or zero-based row/column ids derived from the Matrix id.'),
  layout: MatrixLayoutSchema.optional().describe('Row and column gaps.'),
  defaultCell: CellDefaultSchema.optional(),
});

/**
 * 校验矩阵（Matrix）组件的完整声明输入，支持显式二维单元格（`items`）、二维 JSON 数据（`data`）和骨架占位（`skeleton`）三种互斥来源
 * @description 校验规则确保每行列数一致、自定义索引标签长度与对应轴长度一致、启用按索引命名（`cellIdMode: 'index'`）时已声明矩阵 `id`，且所有显式与派生单元格 `id` 互不重复
 */
export const MatrixSchema = union([
  MatrixBaseSchema.extend({
    items: array(array(union([string(), CellSchema]))).describe('Rectangular rows of explicit cells.'),
    data: never().optional().describe('Not accepted with items.'),
    skeleton: never().optional().describe('Not accepted with items.'),
    dataExpand: never().optional().describe('Only accepted with data.'),
  }),
  MatrixBaseSchema.extend({
    data: array(array(JsonValueSchema).readonly())
      .readonly()
      .describe('Rectangular JSON rows; values inside each cell remain data.'),
    items: never().optional().describe('Not accepted with data.'),
    skeleton: never().optional().describe('Not accepted with data.'),
    dataExpand: DataExpandSchema,
  }),
  MatrixBaseSchema.extend({
    skeleton: MatrixSkeletonSchema.describe('Schematic rectangle without real data.'),
    items: never().optional().describe('Not accepted with skeleton.'),
    data: never().optional().describe('Not accepted with skeleton.'),
    dataExpand: never().optional().describe('Only accepted with data.'),
  }),
])
  .superRefine((node, context) => {
    const rows = node.items ?? node.data ?? node.skeleton.labels;
    const rowCount = rows?.length ?? node.skeleton?.rows ?? 0;
    const columnCount = rows === undefined ? (node.skeleton?.columns ?? 0) : (rows[0]?.length ?? 0);
    const field = node.items !== undefined ? ['items'] : node.data !== undefined ? ['data'] : ['skeleton', 'labels'];
    rows?.forEach((row, index) => {
      if (row.length !== columnCount)
        context.addIssue({
          code: 'custom',
          path: [...field, index],
          message: 'Every row must have the same number of columns.',
        });
    });
    if (typeof node.index === 'object')
      for (const axis of ['row', 'column'] as const) {
        const index = node.index[axis];
        if (
          typeof index === 'object' &&
          index.labels !== undefined &&
          index.labels.length !== (axis === 'row' ? rowCount : columnCount)
        )
          context.addIssue({
            code: 'custom',
            path: ['index', axis, 'labels'],
            message: 'Index labels must match the axis length.',
          });
      }

    if (node.cellIdMode === 'index' && node.id === undefined)
      context.addIssue({ code: 'custom', path: ['id'], message: 'Index cell identity requires a Matrix id.' });
    const seen = new Set<string>();
    node.items?.forEach((row, rowIndex) =>
      row.forEach((cell, columnIndex) => {
        const explicit = typeof cell === 'string' ? undefined : cell.id;
        const ids = new Set<string>();
        if (explicit !== undefined) ids.add(explicit);
        if (node.cellIdMode === 'index' && node.id !== undefined) ids.add(`${node.id}-${rowIndex}-${columnIndex}`);

        for (const id of ids) {
          if (seen.has(id))
            context.addIssue({
              code: 'custom',
              path: ['items', rowIndex, columnIndex, 'id'],
              message: `Duplicate cell id '${id}'.`,
            });

          seen.add(id);
        }
      }),
    );
  })
  .describe('Rectangular cells from explicit items, JSON data, or a schematic skeleton.');

/** 矩阵单条轴（行轴或列轴）的外侧索引配置，支持自动编号或显式标签数组 */
export type IRMatrixAxisIndex = input<typeof MatrixAxisIndexSchema>;

/** 矩阵（Matrix）组件的声明式输入类型，支持 `items`、`data`、`skeleton` 三种互斥数据源并继承容器作用域属性 */
export type IRMatrix = Omit<
  input<typeof MatrixSchema>,
  keyof IRScopeProps | 'items' | 'data' | 'skeleton' | 'dataExpand'
> &
  IRScopeProps &
  (
    | {
        /** 显式声明的二维单元格数组，按行优先排列，每项可为纯文本或单元格配置对象 */
        items: Array<Array<string | IRCell>>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        /** 二维 JSON 数据数组，每项值作为单元格内容展示，嵌套结构按 `dataExpand` 决定是否展开 */
        data: NonNullable<input<typeof MatrixSchema>['data']>;
        items?: never;
        skeleton?: never;
        /**
         * 控制单元格内嵌套 JSON 对象与数组的展开方式，为 `true` 时展开全部非空嵌套结构，为 `false` 时保持文本形式，也可传数组仅展开指定类型
         * @default true
         */
        dataExpand?: input<typeof MatrixSchema>['dataExpand'];
      }
    | {
        /** 不含真实数据的矩形骨架配置，可按行列尺寸生成空白格或按二维文本生成符号格 */
        skeleton: NonNullable<input<typeof MatrixSchema>['skeleton']>;
        items?: never;
        data?: never;
        dataExpand?: never;
      }
  );
