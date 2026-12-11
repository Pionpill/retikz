import type { infer as ZodInfer } from 'zod';
import { array, literal, strictObject } from 'zod';

import { ChartRecipeGuidesSchema, createChartSourceSchema } from '../../_chart/schemas';
import {
  createPointChartMarkSchema,
  PointMarkEncodingSchema,
  PointAutoPaddingSchema,
  PointPositionDomainPaddingSchema,
  PointPropertiesSchema,
} from '../_shared';
import { ChartFamily, ChartType } from '../constants';
import { ScatterChartEncodingsSchema } from './encoding-schema';

/** Scatter recipe 的精确 constant properties schema */
export const ScatterChartPropertiesSchema = PointPropertiesSchema.extend({
  autoPadding: PointAutoPaddingSchema.optional(),
  domainPadding: PointPositionDomainPaddingSchema.optional(),
}).describe('Scatter Chart constant properties');

/** Scatter recipe 允许的有序 Chart mark schema */
export const ScatterChartMarkSchema = createPointChartMarkSchema(
  ChartType.Scatter,
  PointMarkEncodingSchema,
  PointPropertiesSchema,
).describe('Scatter Chart mark payload');

/** Scatter recipe 的严格 recipe envelope */
export const ScatterChartRecipeSchema = strictObject({
  chartType: literal(ChartType.Scatter).describe('Globally unique Scatter recipe key'),
  encodings: ScatterChartEncodingsSchema,
  properties: ScatterChartPropertiesSchema.optional(),
  guides: ChartRecipeGuidesSchema.optional(),
  marks: array(ScatterChartMarkSchema).optional(),
}).describe('Scatter Chart recipe payload');

/** Scatter Chart 精确 Source schema */
export const ScatterChartSchema = createChartSourceSchema(ChartFamily.Point, ScatterChartRecipeSchema).describe(
  'Scatter Chart Source IR',
);

/** 散点图完整 Source IR 类型 */
export type IRScatterChart = ZodInfer<typeof ScatterChartSchema>;

/** 散点图 recipe 契约类型 */
export type IRScatterChartRecipe = ZodInfer<typeof ScatterChartRecipeSchema>;

/** 散点图字段编码映射类型 */
export type IRScatterChartEncodings = ZodInfer<typeof ScatterChartEncodingsSchema>;

/** 散点图视觉属性配置类型 */
export type IRScatterChartProperties = ZodInfer<typeof ScatterChartPropertiesSchema>;
