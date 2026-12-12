import { CssColorSchema } from '@retikz/core';
import { array, strictObject, tuple } from 'zod';
import type { infer as ZodInfer } from 'zod';

import { TableAppearanceDefaultsSchema } from './appearance';
import { TableBordersDefaultsSchema } from './border';
import { TableCellLayoutSchema } from './cell';

/** 校验视觉编码使用的非空分类调色板 */
export const TableCategoricalPaletteSchema = array(CssColorSchema)
  .min(1)
  .describe('Non-empty categorical color palette used by existing Table visual encodings.');

/** 校验连续视觉编码使用的起止双色端点 */
export const TableSequentialPaletteSchema = tuple([CssColorSchema, CssColorSchema]).describe(
  'Two endpoint colors used by existing Table sequential visual encodings.',
);

/** 校验视觉编码比例尺的稀疏默认调色板配置 */
export const TableVisualDefaultsSchema = strictObject({
  categorical: TableCategoricalPaletteSchema.nullable().optional().describe('Default categorical color palette.'),
  sequential: TableSequentialPaletteSchema.nullable().optional().describe('Default sequential color endpoints.'),
})
  .refine(value => Object.keys(value).length > 0, {
    message: 'Table visual defaults must contain at least one field.',
  })
  .describe('Sparse defaults for existing Table builtin visual scale ranges.');

/** 校验表格级稀疏布局默认值，仅包含边框拓扑与边界候选 */
export const TableLayoutDefaultsSchema = strictObject({
  borders: TableBordersDefaultsSchema.nullable().optional().describe('Optional Table border defaults.'),
})
  .refine(value => Object.keys(value).length > 0, {
    message: 'Table layout defaults must contain at least one field.',
  })
  .describe('Sparse Table layout defaults restricted to border topology and candidates.');

/** 校验单个单元格区域的稀疏内边距默认值，`null` 用于清除下层默认值 */
export const TableCellPaddingDefaultsSchema = strictObject({
  padding: TableCellLayoutSchema.shape.padding
    .nullable()
    .describe('Default Cell padding, replaced as one spacing value; null clears lower defaults.'),
})
  .refine(value => Object.keys(value).length > 0, { message: 'Cell padding defaults must contain a field.' })
  .describe('Sparse padding defaults for an existing Table Cell.');

/** 校验按表体与列表头分组的稀疏单元格内边距默认值 */
export const TableCellLayoutDefaultsSchema = strictObject({
  body: TableCellPaddingDefaultsSchema.nullable().optional().describe('Padding defaults for existing body Cells.'),
  columnHeader: TableCellPaddingDefaultsSchema.nullable()
    .optional()
    .describe('Padding defaults for existing column-header Cells.'),
})
  .refine(value => Object.keys(value).length > 0, { message: 'Cell layout defaults must contain a region.' })
  .describe('Sparse Cell padding defaults grouped by location; explicit Cell padding takes precedence.');

/** 校验聚合外观、单元格内边距、边框与视觉编码范围的稀疏表格默认值 */
export const TableDefaultsSchema = strictObject({
  defaultCellLayout: TableCellLayoutDefaultsSchema.nullable().optional(),
  defaultAppearance: TableAppearanceDefaultsSchema.nullable()
    .optional()
    .describe('Default appearance for existing Cell regions.'),
  layout: TableLayoutDefaultsSchema.nullable().optional().describe('Default Table border layout.'),
  defaultVisual: TableVisualDefaultsSchema.nullable()
    .optional()
    .describe('Default ranges for existing visual encodings.'),
}).describe('Sparse Table defaults restricted to existing appearance, Cell padding, border, and visual scale fields.');

/** 视觉编码默认分类调色板 IR */
export type IRTableCategoricalPalette = ZodInfer<typeof TableCategoricalPaletteSchema>;

/** 视觉编码默认连续双色端点 IR */
export type IRTableSequentialPalette = ZodInfer<typeof TableSequentialPaletteSchema>;

/** 视觉编码稀疏默认调色板 IR */
export type IRTableVisualDefaults = ZodInfer<typeof TableVisualDefaultsSchema>;

/** 表格稀疏边框布局默认值 IR */
export type IRTableLayoutDefaults = ZodInfer<typeof TableLayoutDefaultsSchema>;

/** 表格级稀疏默认值聚合片段 IR */
export type IRTableDefaults = ZodInfer<typeof TableDefaultsSchema>;

/** 按单元格语义区域分组的稀疏内边距默认值 IR */
export type IRTableCellLayoutDefaults = ZodInfer<typeof TableCellLayoutDefaultsSchema>;
