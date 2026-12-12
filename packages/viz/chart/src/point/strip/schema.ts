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

/** 条带图确定性抖动配置 schema，抖动坐标轴由 Plot 自动确定 */
export const StripChartJitterSchema = JitterPositionAdjustmentSchema.omit({ kind: true, role: true }).describe(
  'Strip deterministic jitter shorthand without an authored coordinate role',
);

/** 条带图配方的常量属性 schema */
export const StripChartPropertiesSchema = PointPropertiesSchema.extend({
  jitter: StripChartJitterSchema.optional(),
  autoPadding: PointAutoPaddingSchema.optional(),
  domainPadding: PointPositionDomainPaddingSchema.optional(),
}).describe('Strip Chart constant properties');

/** 条带图作者侧图元的常量属性 schema */
export const StripChartMarkPropertiesSchema = PointPropertiesSchema.extend({
  jitter: StripChartJitterSchema.optional(),
}).describe('Strip Chart mark constant properties');

/** 条带图作者侧图元载荷 schema */
export const StripChartMarkSchema = createPointChartMarkSchema(
  ChartType.Strip,
  PointMarkEncodingSchema,
  StripChartMarkPropertiesSchema,
).describe('Strip Chart mark payload');

/** 条带图配方载荷 schema */
export const StripChartRecipeSchema = strictObject({
  chartType: literal(ChartType.Strip).describe('Globally unique Strip recipe key'),
  encodings: StripChartEncodingsSchema,
  properties: StripChartPropertiesSchema.optional(),
  guides: ChartRecipeGuidesSchema.optional(),
  marks: array(StripChartMarkSchema).optional(),
}).describe('Strip Chart recipe payload');

/** 条带图完整 Source IR 的精确校验 schema */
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

/** 条带图作者侧图元属性类型 */
export type IRStripChartMarkProperties = ZodInfer<typeof StripChartMarkPropertiesSchema>;
