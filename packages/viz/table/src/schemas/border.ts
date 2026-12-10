import { StrokeWidthSchema, StrokeDashOffsetSchema, OpacitySchema, PaintValueSchema } from '@retikz/core';
import { PositiveNumberSchema } from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { array, discriminatedUnion, enum as zodEnum, literal, number, strictObject } from 'zod';
import type { infer as ZodInfer } from 'zod';

/** Table border 候选判别值 */
export const TableBorderKind = {
  /** 显式抑制边线 */
  None: 'none',
  /** Core 可表达的线候选 */
  Line: 'line',
} as const;

/** Table border 拓扑模式 */
export const TableBorderMode = {
  /** 共享边参与确定性冲突解析 */
  Collapse: 'collapse',
  /** 每个真实 Cell side 独立绘制 */
  Separate: 'separate',
} as const;

/** Table border 候选判别值 */
export type TableBorderKind = ValueOf<typeof TableBorderKind>;

/** Table border 拓扑模式 */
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

/** Table Cell defaults 的稀疏物理侧边框片段，null 用于清除低优先级候选 */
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

/** Table outer defaults 的稀疏物理侧片段，null 用于清除低优先级候选 */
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

/** Table defaults 的边框布局片段，null 用于清除低优先级模式或候选 */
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

/** 单个 Table border 候选 IR */
export type IRTableBorder = ZodInfer<typeof TableBorderSchema>;

/** Cell 四侧 border 候选 IR */
export type IRTableCellBorders = ZodInfer<typeof TableCellBordersSchema>;

/** Table Cell 稀疏边框默认 IR */
export type IRTableCellBordersDefaults = ZodInfer<typeof TableCellBordersDefaultsSchema>;

/** Table outer boundary 的四侧稀疏 border 候选 IR */
export type IRTableOuterBorders = ZodInfer<typeof TableOuterBordersSchema>;

/** Table outer 稀疏边框默认 IR */
export type IRTableOuterBordersDefaults = ZodInfer<typeof TableOuterBordersDefaultsSchema>;

/** Table 根 border 默认与模式 IR */
export type IRTableBorders = ZodInfer<typeof TableBordersSchema>;

/** Table 稀疏边框布局默认 IR */
export type IRTableBordersDefaults = ZodInfer<typeof TableBordersDefaultsSchema>;
