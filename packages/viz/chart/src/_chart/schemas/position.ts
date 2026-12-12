import { NonBlankStringSchema } from '@retikz/foundation';
import {
  BandScaleSchema,
  CustomScaleSchema,
  LinearScaleSchema,
  LogScaleSchema,
  PlotPartitionDimensionsSchema,
  PointScaleSchema,
  PowScaleSchema,
  RadialScaleSchema,
  SqrtScaleSchema,
  SymlogScaleSchema,
  TimeScaleSchema,
} from '@retikz/plot';
import type { infer as ZodInfer, RefinementCtx } from 'zod';
import { union, strictObject, boolean } from 'zod';

import {
  createChartAggregateMappingSchema,
  createChartDirectMappingSchema,
  createChartScaleBindingSchema,
} from './encoding';

/** Chart 位置通道允许使用的尺度 operation */
const ChartPositionScaleOperationSchema = union([
  LinearScaleSchema,
  BandScaleSchema,
  PointScaleSchema,
  TimeScaleSchema,
  LogScaleSchema,
  PowScaleSchema,
  SqrtScaleSchema,
  SymlogScaleSchema,
  RadialScaleSchema,
  CustomScaleSchema,
]).describe('Chart position scale operation');

/** Chart 位置通道的尺度绑定 */
export const ChartPositionScaleBindingSchema = createChartScaleBindingSchema(ChartPositionScaleOperationSchema);

/**
 * 创建指定 chartType 的位置通道（`x` 或 `y`）字段映射 schema，支持字段名简写、直接映射与聚合映射
 * @param role 位置通道角色
 * @param chartType 用于错误提示与描述的图表名称
 * @returns 位置通道字段映射的联合 schema
 */
export const createChartPositionEncodingSchema = (role: 'x' | 'y', chartType: string) =>
  union([
    NonBlankStringSchema,
    createChartDirectMappingSchema(ChartPositionScaleBindingSchema),
    createChartAggregateMappingSchema(ChartPositionScaleBindingSchema),
  ]).describe(`${chartType} ${role} field mapping`);

/** Chart 分面维度字段映射 */
export const ChartPartitionEncodingSchema = union([NonBlankStringSchema, PlotPartitionDimensionsSchema]).describe(
  'Chart facet partition field mapping',
);

type IRChartPositionEncoding = ZodInfer<ReturnType<typeof createChartPositionEncodingSchema>>;

type ChartFacetEncodingPlan = Readonly<{
  x: IRChartPositionEncoding;
  y: IRChartPositionEncoding;
  row?: unknown;
  column?: unknown;
  facet?: unknown;
}>;

/**
 * 校验 `facet` 选项必须伴随 `row` 或 `column` 分面维度一起出现
 * @param encodings 包含分面相关字段的编码对象
 * @param context Zod 精细校验上下文
 * @param chartType 用于报错消息的图表名称
 */
export const refineChartFacetEncodings = (
  encodings: ChartFacetEncodingPlan,
  context: RefinementCtx,
  chartType: string,
): void => {
  const hasFacetDimensions = encodings.row !== undefined || encodings.column !== undefined;
  if (encodings.facet !== undefined && !hasFacetDimensions) {
    context.addIssue({
      code: 'custom',
      path: ['facet'],
      message: `${chartType} facet options require row or column encoding`,
    });
  }
};
/** Chart 配方默认 guide（坐标轴、网格线、图例）的稀疏开关 schema */
export const ChartRecipeGuidesSchema = strictObject({
  axis: boolean().optional().describe('Whether the recipe generates default axis guides'),
  grid: boolean().optional().describe('Whether generated axis guides include grid lines'),
  legend: boolean().optional().describe('Whether the recipe generates default legend guides'),
}).describe('Sparse Chart recipe guide generation controls');

/** Chart 配方默认 guide 开关的 IR 类型 */
export type IRChartRecipeGuides = ZodInfer<typeof ChartRecipeGuidesSchema>;
