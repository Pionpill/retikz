import { PlotFacetOptionsSchema } from '@retikz/plot';
import { strictObject } from 'zod';
import type { infer as ZodInfer } from 'zod';

import {
  ChartPositionScaleBindingSchema,
  ChartPartitionEncodingSchema,
  createChartPositionEncodingSchema,
  refineChartFacetEncodings,
} from '../../_chart/schemas';
import {
  PointColorEncodingSchema,
  PointColorScaleBindingSchema,
  PointOpacityEncodingSchema,
  PointShapeEncodingSchema,
  PointSizeEncodingSchema,
} from '../_shared';

/** 校验散点图位置通道的尺度操作或已有尺度引用 */
export const ScatterPositionScaleBindingSchema = ChartPositionScaleBindingSchema.describe(
  'Scatter position scale binding',
);

/** 校验散点图颜色通道的尺度操作或已有尺度引用 */
export const ScatterColorScaleBindingSchema = PointColorScaleBindingSchema.describe('Scatter color scale binding');

/** 校验散点图 x 通道的字段、聚合或变换输出映射及可选尺度 */
export const ScatterXEncodingSchema = createChartPositionEncodingSchema('x', 'Scatter');

/** 校验散点图 y 通道的字段、聚合或变换输出映射及可选尺度 */
export const ScatterYEncodingSchema = createChartPositionEncodingSchema('y', 'Scatter');

/** 校验散点图颜色通道的字段或聚合映射及可选尺度 */
export const ScatterColorEncodingSchema = PointColorEncodingSchema.describe('Scatter color field mapping');

/** 校验散点图尺寸通道的字段、聚合或变换输出映射及可选平方根尺度 */
export const ScatterSizeEncodingSchema = PointSizeEncodingSchema.describe('Scatter size field mapping');

/** 校验散点图透明度通道的字段、聚合或变换输出映射及可选线性尺度 */
export const ScatterOpacityEncodingSchema = PointOpacityEncodingSchema.describe('Scatter opacity field mapping');

/** 校验散点图形状通道的字段名或直接字段映射 */
export const ScatterShapeEncodingSchema = PointShapeEncodingSchema.describe('Scatter shape field mapping');

/** 校验散点图必填的 x、y 通道及可选视觉映射和分面设置 */
export const ScatterChartEncodingsSchema = strictObject({
  x: ScatterXEncodingSchema,
  y: ScatterYEncodingSchema,
  color: ScatterColorEncodingSchema.optional(),
  size: ScatterSizeEncodingSchema.optional(),
  opacity: ScatterOpacityEncodingSchema.optional(),
  shape: ScatterShapeEncodingSchema.optional(),
  row: ChartPartitionEncodingSchema.optional(),
  column: ChartPartitionEncodingSchema.optional(),
  facet: PlotFacetOptionsSchema.optional(),
})
  .superRefine((encodings, context) => refineChartFacetEncodings(encodings, context, 'Scatter'))
  .describe('Scatter Chart exact field mapping plan');

/** 散点图位置轴比例尺绑定 */
export type IRScatterPositionScaleBinding = ZodInfer<typeof ScatterPositionScaleBindingSchema>;

/** 散点图颜色比例尺绑定 */
export type IRScatterColorScaleBinding = ZodInfer<typeof ScatterColorScaleBindingSchema>;

/** 散点图水平位置字段编码 */
export type IRScatterXEncoding = ZodInfer<typeof ScatterXEncodingSchema>;

/** 散点图垂直位置字段编码 */
export type IRScatterYEncoding = ZodInfer<typeof ScatterYEncodingSchema>;

/** 散点图颜色字段编码 */
export type IRScatterColorEncoding = ZodInfer<typeof ScatterColorEncodingSchema>;

/** 散点图尺寸字段编码 */
export type IRScatterSizeEncoding = ZodInfer<typeof ScatterSizeEncodingSchema>;

/** 散点图透明度字段编码 */
export type IRScatterOpacityEncoding = ZodInfer<typeof ScatterOpacityEncodingSchema>;

/** 散点图形状字段编码 */
export type IRScatterShapeEncoding = ZodInfer<typeof ScatterShapeEncodingSchema>;
