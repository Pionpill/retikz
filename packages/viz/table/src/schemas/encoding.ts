import { createOpenStringSchema, JsonObjectSchema, NonBlankStringSchema } from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { enum as zodEnum, literal, strictObject, string, union } from 'zod';
import type { infer as ZodInfer } from 'zod';

import { TableCellSelectorSchema } from './rule';

/** 单元格视觉编码可写入的颜色通道枚举 */
export const TableVisualChannel = {
  /** 单元格背景填充颜色 */
  BackgroundFill: 'backgroundFill',
  /** 单元格内容主颜色 */
  ContentColor: 'contentColor',
} as const;

/** 内置单元格视觉比例尺名称枚举 */
export const BuiltinTableCellVisualScale = {
  /** 离散分类颜色映射 */
  OrdinalColor: 'ordinal-color',
  /** 连续数值线性颜色插值 */
  SequentialColor: 'sequential-color',
  /** 按数值阈值分段的颜色映射 */
  ThresholdColor: 'threshold-color',
} as const;

/** 单元格视觉编码颜色通道 */
export type TableVisualChannel = ValueOf<typeof TableVisualChannel>;

/** 校验内置与自定义注册的单元格视觉比例尺名称 */
export const TableCellVisualScaleNameSchema = createOpenStringSchema(BuiltinTableCellVisualScale).describe(
  'Registered Table Cell visual scale definition name.',
);

/** 校验表格视觉比例尺的注册名称与选项引用 */
export const TableVisualScaleRefSchema = strictObject({
  name: TableCellVisualScaleNameSchema,
  options: JsonObjectSchema.optional().describe('JSON-safe options parsed by the selected visual scale definition.'),
}).describe('Reference to a registered Table Cell visual scale definition.');

/** 校验按顺序作用于原始单元格标量值的视觉编码声明 */
export const TableCellVisualEncodingSchema = strictObject({
  id: NonBlankStringSchema.describe('Stable visual encoding id unique within one Table.'),
  selector: TableCellSelectorSchema.describe('Value Cell candidates selected from the canonical Table model.'),
  channel: zodEnum(TableVisualChannel).describe('Single Cell appearance color channel owned by this encoding.'),
  scale: TableVisualScaleRefSchema.describe('Visual scale used to map selected raw scalar values to colors.'),
  legend: union([
    literal(false),
    strictObject({
      title: string().optional().describe('Optional Table-owned title forwarded with the Legend descriptor.'),
    }),
  ])
    .optional()
    .describe('Explicit Legend descriptor opt-in; false or omission produces no descriptor.'),
}).describe('Ordered Table Cell visual encoding over canonical raw scalar values.');

/** 表格视觉比例尺引用 IR */
export type IRTableVisualScaleRef = ZodInfer<typeof TableVisualScaleRefSchema>;

/** 单元格视觉编码声明 IR */
export type IRTableCellVisualEncoding = ZodInfer<typeof TableCellVisualEncodingSchema>;
