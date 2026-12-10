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

/** 校验气泡图位置通道的尺度操作或已有尺度引用 */
export const BubblePositionScaleBindingSchema = ChartPositionScaleBindingSchema.describe(
  'Bubble position scale binding',
);

/** 校验气泡图颜色通道的尺度操作或已有尺度引用 */
export const BubbleColorScaleBindingSchema = PointColorScaleBindingSchema.describe('Bubble color scale binding');

/** 校验气泡图 x 通道的字段、聚合或变换输出映射及可选尺度 */
export const BubbleXEncodingSchema = createChartPositionEncodingSchema('x', 'Bubble');

/** 校验气泡图 y 通道的字段、聚合或变换输出映射及可选尺度 */
export const BubbleYEncodingSchema = createChartPositionEncodingSchema('y', 'Bubble');

/** 校验气泡图颜色通道的字段或聚合映射及可选尺度 */
export const BubbleColorEncodingSchema = PointColorEncodingSchema.describe('Bubble color field mapping');

/** 校验气泡图尺寸通道的字段、聚合或变换输出映射及可选平方根尺度 */
export const BubbleSizeEncodingSchema = PointSizeEncodingSchema.describe('Bubble size field mapping');

/** 校验气泡图透明度通道的字段、聚合或变换输出映射及可选线性尺度 */
export const BubbleOpacityEncodingSchema = PointOpacityEncodingSchema.describe('Bubble opacity field mapping');

/** 校验气泡图形状通道的字段名或直接字段映射 */
export const BubbleShapeEncodingSchema = PointShapeEncodingSchema.describe('Bubble shape field mapping');

/** Bubble Chart 精确字段映射计划 */
export const BubbleChartEncodingsSchema = strictObject({
  x: BubbleXEncodingSchema,
  y: BubbleYEncodingSchema,
  size: BubbleSizeEncodingSchema,
  color: BubbleColorEncodingSchema.optional(),
  opacity: BubbleOpacityEncodingSchema.optional(),
  shape: BubbleShapeEncodingSchema.optional(),
  row: ChartPartitionEncodingSchema.optional(),
  column: ChartPartitionEncodingSchema.optional(),
  facet: PlotFacetOptionsSchema.optional(),
})
  .superRefine((encodings, context) => refineChartFacetEncodings(encodings, context, 'Bubble'))
  .describe('Bubble Chart exact field mapping plan');

/** 气泡图位置轴比例尺绑定 */
export type IRBubblePositionScaleBinding = ZodInfer<typeof BubblePositionScaleBindingSchema>;

/** 气泡图颜色比例尺绑定 */
export type IRBubbleColorScaleBinding = ZodInfer<typeof BubbleColorScaleBindingSchema>;

/** 气泡图水平位置字段编码 */
export type IRBubbleXEncoding = ZodInfer<typeof BubbleXEncodingSchema>;

/** 气泡图垂直位置字段编码 */
export type IRBubbleYEncoding = ZodInfer<typeof BubbleYEncodingSchema>;

/** 气泡图颜色字段编码 */
export type IRBubbleColorEncoding = ZodInfer<typeof BubbleColorEncodingSchema>;

/** 气泡图尺寸字段编码 */
export type IRBubbleSizeEncoding = ZodInfer<typeof BubbleSizeEncodingSchema>;

/** 气泡图透明度字段编码 */
export type IRBubbleOpacityEncoding = ZodInfer<typeof BubbleOpacityEncodingSchema>;

/** 气泡图形状字段编码 */
export type IRBubbleShapeEncoding = ZodInfer<typeof BubbleShapeEncodingSchema>;
