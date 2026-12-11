import { NonBlankStringSchema } from '@retikz/foundation';
import { OrdinalScaleSchema, PlotFacetOptionsSchema } from '@retikz/plot';
import { strictObject, union } from 'zod';
import type { infer as ZodInfer } from 'zod';

import {
  ChartPartitionEncodingSchema,
  createChartPositionEncodingSchema,
  refineChartFacetEncodings,
  createChartDirectMappingSchema,
  createChartScaleBindingSchema,
} from '../../_chart/schemas';

/** Regression series 允许的 ordinal scale 绑定 */
export const RegressionSeriesScaleBindingSchema = createChartScaleBindingSchema(OrdinalScaleSchema).describe(
  'Regression series ordinal scale binding',
);

/** Regression x 位置字段映射 */
export const RegressionXEncodingSchema = createChartPositionEncodingSchema('x', 'Regression');

/** Regression y 位置字段映射 */
export const RegressionYEncodingSchema = createChartPositionEncodingSchema('y', 'Regression');

/** Regression recipe-only series 直接字段映射 */
export const RegressionSeriesEncodingSchema = union([
  NonBlankStringSchema,
  createChartDirectMappingSchema(RegressionSeriesScaleBindingSchema),
]).describe('Regression recipe-only direct series field mapping');

/** Regression Chart 精确字段映射计划 */
export const RegressionChartEncodingsSchema = strictObject({
  x: RegressionXEncodingSchema,
  y: RegressionYEncodingSchema,
  series: RegressionSeriesEncodingSchema.optional(),
  row: ChartPartitionEncodingSchema.optional(),
  column: ChartPartitionEncodingSchema.optional(),
  facet: PlotFacetOptionsSchema.optional(),
})
  .superRefine((encodings, context) => refineChartFacetEncodings(encodings, context, 'Regression'))
  .describe('Regression Chart exact field mapping plan');

/** Regression series ordinal scale 绑定 */
export type IRRegressionSeriesScaleBinding = ZodInfer<typeof RegressionSeriesScaleBindingSchema>;

/** Regression x 字段映射 */
export type IRRegressionXEncoding = ZodInfer<typeof RegressionXEncodingSchema>;

/** Regression y 字段映射 */
export type IRRegressionYEncoding = ZodInfer<typeof RegressionYEncodingSchema>;

/** Regression recipe-only series 字段映射 */
export type IRRegressionSeriesEncoding = ZodInfer<typeof RegressionSeriesEncodingSchema>;
