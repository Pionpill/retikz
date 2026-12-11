import { TextBlockSchema } from '@retikz/core';
import { NonBlankStringSchema } from '@retikz/foundation';
import type { infer as ZodInfer } from 'zod';
import { array, boolean, null as zodNull, number, strictObject, string, union } from 'zod';

/** 校验分区顺序与分面身份使用的有限 JSON 标量 */
export const PlotPartitionScalarSchema = union([string(), number(), boolean(), zodNull()]).describe(
  'Finite JSON scalar used by Plot partition ordering and facet panel identity',
);

const PlotPartitionLabelOverrideSchema = strictObject({
  value: PlotPartitionScalarSchema.describe('Partition value whose generated label is overridden'),
  label: TextBlockSchema.describe('Display text block used for this partition value'),
}).describe('Display label override for one partition value');

/** 校验按字段划分数据的分区维度及其顺序、标签 */
export const PlotPartitionDimensionSchema = strictObject({
  field: NonBlankStringSchema.describe('Data field path used to partition rows'),
  order: array(PlotPartitionScalarSchema)
    .optional()
    .describe('Explicit order for present partition values; other present values follow in first-seen order'),
  labels: array(PlotPartitionLabelOverrideSchema)
    .optional()
    .describe('Optional display labels for partition values; unmatched values fall back to String(value)'),
}).describe('Plot data partition dimension');

/** 校验一个或多个数据分区维度 */
export const PlotPartitionDimensionsSchema = union([
  PlotPartitionDimensionSchema,
  array(PlotPartitionDimensionSchema).min(1),
]).describe('One or more Plot partition dimensions');

/** facet使用的有限JSON partition scalar */
export type PlotPartitionScalar = ZodInfer<typeof PlotPartitionScalarSchema>;

/** Plot partition字段、顺序与label声明 */
export type IRPlotPartitionDimension = ZodInfer<typeof PlotPartitionDimensionSchema>;
