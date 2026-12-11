import { JitterPositionAdjustmentSchema } from '@retikz/plot';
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
import { StripChartEncodingsSchema } from './encoding-schema';

/** Strip jitter shorthand，不允许作者指定由 Plot 自动选择的 role */
export const StripChartJitterSchema = JitterPositionAdjustmentSchema.omit({ kind: true, role: true }).describe(
  'Strip deterministic jitter shorthand without an authored coordinate role',
);

/** Strip recipe 的精确 constant properties schema */
export const StripChartPropertiesSchema = PointPropertiesSchema.extend({
  jitter: StripChartJitterSchema.optional(),
  autoPadding: PointAutoPaddingSchema.optional(),
  domainPadding: PointPositionDomainPaddingSchema.optional(),
}).describe('Strip Chart constant properties');

/** Strip authored mark 的精确 constant properties schema */
export const StripChartMarkPropertiesSchema = PointPropertiesSchema.extend({
  jitter: StripChartJitterSchema.optional(),
}).describe('Strip Chart mark constant properties');

/** Strip recipe 允许的有序 Chart mark schema */
export const StripChartMarkSchema = createPointChartMarkSchema(
  ChartType.Strip,
  PointMarkEncodingSchema,
  StripChartMarkPropertiesSchema,
).describe('Strip Chart mark payload');

/** Strip recipe 的严格 recipe envelope */
export const StripChartRecipeSchema = strictObject({
  chartType: literal(ChartType.Strip).describe('Globally unique Strip recipe key'),
  encodings: StripChartEncodingsSchema,
  properties: StripChartPropertiesSchema.optional(),
  guides: ChartRecipeGuidesSchema.optional(),
  marks: array(StripChartMarkSchema).optional(),
}).describe('Strip Chart recipe payload');

/** Strip Chart 精确 Source schema */
export const StripChartSchema = createChartSourceSchema(ChartFamily.Point, StripChartRecipeSchema).describe(
  'Strip Chart Source IR',
);

/** 条带图完整 Source IR 类型 */
export type IRStripChart = ZodInfer<typeof StripChartSchema>;

/** 条带图 recipe 契约类型 */
export type IRStripChartRecipe = ZodInfer<typeof StripChartRecipeSchema>;

/** 条带图字段编码映射类型 */
export type IRStripChartEncodings = ZodInfer<typeof StripChartEncodingsSchema>;

/** 条带图视觉属性配置类型 */
export type IRStripChartProperties = ZodInfer<typeof StripChartPropertiesSchema>;

/** 条带图抖动配置类型 */
export type IRStripChartJitter = ZodInfer<typeof StripChartJitterSchema>;

/** 条带图内部 mark 属性类型 */
export type IRStripChartMarkProperties = ZodInfer<typeof StripChartMarkPropertiesSchema>;
