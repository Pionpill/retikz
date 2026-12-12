import { StrokeWidthSchema, StrokeDashOffsetSchema, OpacitySchema, PaintValueSchema } from '@retikz/core';
import { PositiveNumberSchema } from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { array, discriminatedUnion, enum as zodEnum, literal, number, strictObject } from 'zod';
import type { infer as ZodInfer } from 'zod';

/** 表格边框候选类型枚举 */
export const TableBorderKind = {
  /** 显式隐藏边线 */
  None: 'none',
  /** Core 可绘制的描边线候选 */
  Line: 'line',
} as const;

/** 表格边框拓扑模式枚举 */
export const TableBorderMode = {
  /** 相邻单元格共享边合并并按优先级冲突解析 */
  Collapse: 'collapse',
  /** 每个单元格的四条物理边独立绘制 */
  Separate: 'separate',
} as const;

/** 表格边框候选类型 */
export type TableBorderKind = ValueOf<typeof TableBorderKind>;

/** 表格边框拓扑模式 */
export type TableBorderMode = ValueOf<typeof TableBorderMode>;

const buildNonEmptyFieldsRefineOptions = (label: string) => ({
  message: `${label} must contain at least one field.`,
});

/** 校验边框候选的线条或隐藏判别种类 */
export const TableBorderKindSchema = zodEnum(TableBorderKind).describe('Discriminator for a Table border candidate.');

/** 校验共享边合并或逐单元格独立绘制的边框模式 */
export const TableBorderModeSchema = zodEnum(TableBorderMode).describe(
  'Shared-edge collapse or per-Cell separate mode.',
);

const TableBorderPrioritySchema = number().refine(Number.isInteger, {
  message: 'Border priority must be a finite integer.',
});

/** 校验显式抑制边框的候选项及其冲突优先级 */
export const TableNoBorderSchema = strictObject({
  kind: literal(TableBorderKind.None).describe('Discriminator for an explicit hidden border candidate.'),
  priority: TableBorderPrioritySchema.optional().describe('Finite integer conflict priority. Omitted fields use 0.'),
}).describe('Explicit Table border suppression candidate.');

/** 校验可输出为 Core 描边的边框候选及其冲突优先级 */
export const TableLineBorderSchema = strictObject({
  kind: literal(TableBorderKind.Line).describe('Discriminator for a Table line border candidate.'),
  stroke: PaintValueSchema.refine(value => value !== 'none', {
    message: 'Table border stroke must not be none.',
  })
    .optional()
    .describe('Core paint for the border line. Omitted fields use currentColor.'),
  width: StrokeWidthSchema.optional().describe('Nonnegative border width. Omitted fields use 1.'),
  strokeOpacity: OpacitySchema.optional().describe('Border stroke opacity. Omitted fields use 1.'),
  dashPattern: array(PositiveNumberSchema)
    .min(1)
    .optional()
    .describe('Optional non-empty positive dash pattern; omission means solid.'),
  dashOffset: StrokeDashOffsetSchema.optional().describe('Finite dash offset. Omitted fields use 0.'),
  priority: TableBorderPrioritySchema.optional().describe('Finite integer conflict priority. Omitted fields use 0.'),
}).describe('Core-compatible Table line border candidate.');

/** 校验显式隐藏或线条形式的边框候选 */
export const TableBorderSchema = discriminatedUnion('kind', [TableNoBorderSchema, TableLineBorderSchema]).describe(
  'Table border candidate: explicit none or a complete line source.',
);

/** 校验单元格四条物理边各自的可选边框候选 */
export const TableCellBordersSchema = strictObject({
  top: TableBorderSchema.optional().describe('Optional top-side border candidate.'),
  right: TableBorderSchema.optional().describe('Optional right-side border candidate.'),
  bottom: TableBorderSchema.optional().describe('Optional bottom-side border candidate.'),
  left: TableBorderSchema.optional().describe('Optional left-side border candidate.'),
}).describe('Optional physical-side border candidates for one Table Cell.');

/** 校验单元格四条物理边的稀疏边框默认值，`null` 用于清除下层默认值 */
export const TableCellBordersDefaultsSchema = strictObject({
  top: TableBorderSchema.nullable()
    .optional()
    .describe('Optional top-side border candidate or null to clear defaults.'),
  right: TableBorderSchema.nullable()
    .optional()
    .describe('Optional right-side border candidate or null to clear defaults.'),
  bottom: TableBorderSchema.nullable()
    .optional()
    .describe('Optional bottom-side border candidate or null to clear defaults.'),
  left: TableBorderSchema.nullable()
    .optional()
    .describe('Optional left-side border candidate or null to clear defaults.'),
})
  .refine(value => Object.keys(value).length > 0, buildNonEmptyFieldsRefineOptions('Table Cell border defaults'))
  .describe('Sparse physical-side border defaults for an existing Table Cell.');

/** 校验表格整体四条外边界的稀疏边框候选 */
export const TableOuterBordersSchema = strictObject({
  top: TableBorderSchema.optional().describe('Optional top-side outer border candidate.'),
  right: TableBorderSchema.optional().describe('Optional right-side outer border candidate.'),
  bottom: TableBorderSchema.optional().describe('Optional bottom-side outer border candidate.'),
  left: TableBorderSchema.optional().describe('Optional left-side outer border candidate.'),
}).describe('Sparse physical-side candidates for the Table outer boundary.');

/** 校验表格四条外边界的稀疏边框默认值，`null` 用于清除下层默认值 */
export const TableOuterBordersDefaultsSchema = strictObject({
  top: TableBorderSchema.nullable().optional().describe('Optional top-side outer candidate or null to clear defaults.'),
  right: TableBorderSchema.nullable()
    .optional()
    .describe('Optional right-side outer candidate or null to clear defaults.'),
  bottom: TableBorderSchema.nullable()
    .optional()
    .describe('Optional bottom-side outer candidate or null to clear defaults.'),
  left: TableBorderSchema.nullable()
    .optional()
    .describe('Optional left-side outer candidate or null to clear defaults.'),
})
  .refine(value => Object.keys(value).length > 0, buildNonEmptyFieldsRefineOptions('Table outer border defaults'))
  .describe('Sparse physical-side defaults for the Table outer boundary.');

/** 校验表格边框拓扑模式、外边框与内部网格默认候选 */
export const TableBordersSchema = strictObject({
  mode: TableBorderModeSchema.optional().describe('Border topology mode. Omitted fields use collapse.'),
  outer: TableOuterBordersSchema.optional().describe('Optional physical-side outer-boundary defaults.'),
  horizontal: TableBorderSchema.optional().describe('Optional internal row-boundary default candidate.'),
  vertical: TableBorderSchema.optional().describe('Optional internal column-boundary default candidate.'),
}).describe('Table-wide border topology and default candidates.');

/** 校验表格边框拓扑与网格边框默认值，`null` 用于清除下层默认值 */
export const TableBordersDefaultsSchema = strictObject({
  mode: TableBorderModeSchema.nullable()
    .optional()
    .describe('Optional border topology mode or null to clear defaults.'),
  outer: TableOuterBordersDefaultsSchema.nullable().optional().describe('Optional outer-boundary defaults.'),
  horizontal: TableBorderSchema.nullable()
    .optional()
    .describe('Optional horizontal candidate or null to clear defaults.'),
  vertical: TableBorderSchema.nullable().optional().describe('Optional vertical candidate or null to clear defaults.'),
})
  .refine(value => Object.keys(value).length > 0, buildNonEmptyFieldsRefineOptions('Table border defaults'))
  .describe('Sparse Table border defaults for existing Table edges.');

/** 单个表格边框候选 IR */
export type IRTableBorder = ZodInfer<typeof TableBorderSchema>;

/** 单元格四边边框候选 IR */
export type IRTableCellBorders = ZodInfer<typeof TableCellBordersSchema>;

/** 单元格稀疏边框默认值 IR */
export type IRTableCellBordersDefaults = ZodInfer<typeof TableCellBordersDefaultsSchema>;

/** 表格外边界四边边框候选 IR */
export type IRTableOuterBorders = ZodInfer<typeof TableOuterBordersSchema>;

/** 表格外边界稀疏边框默认值 IR */
export type IRTableOuterBordersDefaults = ZodInfer<typeof TableOuterBordersDefaultsSchema>;

/** 表格边框拓扑与默认候选 IR */
export type IRTableBorders = ZodInfer<typeof TableBordersSchema>;

/** 表格稀疏边框布局默认值 IR */
export type IRTableBordersDefaults = ZodInfer<typeof TableBordersDefaultsSchema>;
