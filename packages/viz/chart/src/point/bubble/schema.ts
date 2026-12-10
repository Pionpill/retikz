import type { infer as ZodInfer } from 'zod';
import { array, literal, strictObject } from 'zod';

import { ChartRecipeGuidesSchema, createChartSourceSchema } from '../../_chart/schemas';
import {
  createPointChartMarkSchema,
  PointMarkEncodingWithoutSizeSchema,
  PointAutoPaddingSchema,
  PointPositionDomainPaddingSchema,
  PointPropertiesWithoutSizeSchema,
} from '../_shared';
import { ChartFamily, ChartType } from '../constants';
import { BubbleChartEncodingsSchema } from './encoding-schema';

/** Bubble recipe 的精确 constant properties schema */
export const BubbleChartPropertiesSchema = PointPropertiesWithoutSizeSchema.extend({
  autoPadding: PointAutoPaddingSchema.default('point-aware')
    .optional()
    .describe('Automatic padding strategy; Bubble defaults to point-aware because glyph radii vary'),
  domainPadding: PointPositionDomainPaddingSchema.optional(),
}).describe('Bubble Chart constant properties without size');

/** Bubble recipe 允许的有序 Chart mark schema */
export const BubbleChartMarkSchema = createPointChartMarkSchema(
  ChartType.Bubble,
  PointMarkEncodingWithoutSizeSchema,
  PointPropertiesWithoutSizeSchema,
).describe('Bubble Chart mark payload');

/** Bubble recipe 的严格 recipe envelope */
export const BubbleChartRecipeSchema = strictObject({
  chartType: literal(ChartType.Bubble).describe('Globally unique Bubble recipe key'),
  encodings: BubbleChartEncodingsSchema,
  properties: BubbleChartPropertiesSchema.prefault({}).optional(),
  guides: ChartRecipeGuidesSchema.optional(),
  marks: array(BubbleChartMarkSchema).optional(),
}).describe('Bubble Chart recipe payload');

/** Bubble Chart 精确 Source schema */
export const BubbleChartSchema = createChartSourceSchema(ChartFamily.Point, BubbleChartRecipeSchema).describe(
  'Bubble Chart Source IR',
);

/** 气泡图完整 Source IR 类型 */
export type IRBubbleChart = ZodInfer<typeof BubbleChartSchema>;

/** 气泡图 recipe 契约类型 */
export type IRBubbleChartRecipe = ZodInfer<typeof BubbleChartRecipeSchema>;

/** 气泡图字段编码映射类型 */
export type IRBubbleChartEncodings = ZodInfer<typeof BubbleChartEncodingsSchema>;

/** 气泡图视觉属性配置类型 */
export type IRBubbleChartProperties = ZodInfer<typeof BubbleChartPropertiesSchema>;
