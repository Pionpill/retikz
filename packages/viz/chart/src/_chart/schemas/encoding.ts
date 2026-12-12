import { DataScalarReducerOperationSchema } from '@retikz/data';
import { NonBlankStringSchema } from '@retikz/foundation';
import type { IRPlotScaleOperation } from '@retikz/plot';
import type { ZodType } from 'zod';
import { strictObject, union } from 'zod';

/**
 * 创建接受已有比例尺引用或比例尺操作声明的校验 schema
 * @template TOperation 允许声明的 Plot 比例尺操作类型
 * @param operationSchema 校验内联比例尺操作的 schema
 * @returns 联合 `{ reference }` 与 `{ operation }` 的严格对象 schema
 */
export const createChartScaleBindingSchema = <TOperation extends IRPlotScaleOperation>(
  operationSchema: ZodType<TOperation>,
) =>
  union([
    strictObject({
      reference: NonBlankStringSchema.describe('Existing named Plot scale'),
    }),
    strictObject({
      operation: operationSchema.describe('Authored named Plot scale operation'),
    }),
  ]).describe('Named Plot scale operation or reference');

/**
 * 创建直接绑定已有字段的映射 schema，传入 `scaleSchema` 时允许声明可选的 `scale` 绑定
 * @template TScale 可选比例尺绑定的类型，默认为 `never`
 * @param scaleSchema 可选的比例尺绑定校验 schema
 * @returns 直接字段映射的严格对象 schema
 */
export const createChartDirectMappingSchema = <TScale = never>(scaleSchema?: ZodType<TScale>) =>
  strictObject({
    field: NonBlankStringSchema.describe('Existing field bound directly to this encoding slot'),
    ...(scaleSchema === undefined ? {} : { scale: scaleSchema.optional() }),
  }).describe('Direct Chart field mapping');

/**
 * 创建绑定单值聚合结果的映射 schema，传入 `scaleSchema` 时允许声明可选的 `scale` 绑定
 * @template TScale 可选比例尺绑定的类型，默认为 `never`
 * @param scaleSchema 可选的比例尺绑定校验 schema
 * @returns 聚合字段映射的严格对象 schema
 */
export const createChartAggregateMappingSchema = <TScale = never>(scaleSchema?: ZodType<TScale>) =>
  strictObject({
    aggregate: DataScalarReducerOperationSchema.describe('Single-scalar aggregate operation'),
    ...(scaleSchema === undefined ? {} : { scale: scaleSchema.optional() }),
  }).describe('Aggregate Chart field mapping');
