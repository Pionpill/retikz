import type { JsonObject } from '@retikz/foundation';
import { JsonObjectSchema, JsonValueSchema, NonBlankStringSchema, PositiveNumberSchema } from '@retikz/foundation';
import { LayoutContainerBoxSchema, LayoutGapSchema } from '@retikz/layout';
import { PlotSchema } from '@retikz/plot';
import { SurfaceBackgroundSchema } from '@retikz/standard/presentation';
import type { infer as ZodInfer, ZodLiteral, ZodObject, ZodType } from 'zod';
import { array, literal, object, strictObject } from 'zod';

import { CHART_NAMESPACE } from '../constants';
import { ChartPlotExtensionSchema } from './plot-extension';
import { ChartPresentationSchema } from './presentation';
import { ChartDefaultsSchema } from './theme';

const ChartPaddingSchema = LayoutContainerBoxSchema.shape.padding.unwrap();

/** 图表外层布局配置（宽高、内边距与展示区域间距）的校验 schema */
export const ChartLayoutSchema = strictObject({
  width: PositiveNumberSchema.optional().describe('External Chart border-box width'),
  height: PositiveNumberSchema.optional().describe('External Chart border-box height'),
  padding: ChartPaddingSchema.optional().describe(
    'Chart shell padding around existing presentation regions and Plot content',
  ),
  gap: LayoutGapSchema.optional().describe('Gap between existing Chart presentation regions and Plot content'),
}).describe('Chart shell layout; width and height never enter Plot Source IR');

/** 内部 erased recipe shell schema；仅用于推导通用 Source 类型 */
const ChartRecipeShellSchema = object({
  chartType: NonBlankStringSchema.describe('Globally unique recipe key'),
  encodings: JsonObjectSchema.describe('Recipe-owned field-bound encoding roles'),
  properties: JsonObjectSchema.optional().describe('Recipe-owned constant properties'),
  marks: array(object({ kind: NonBlankStringSchema.describe('Registered Chart mark kind') }).catchall(JsonValueSchema))
    .optional()
    .describe('Ordered Chart marks'),
}).catchall(JsonValueSchema);

const ChartSourceFieldsSchema = strictObject({
  namespace: literal(CHART_NAMESPACE).describe('Chart namespace discriminator'),
  id: NonBlankStringSchema.optional().describe('Optional Chart identity'),
  background: SurfaceBackgroundSchema.optional().describe('Chart surface background'),
  presentation: ChartPresentationSchema.optional(),
  defaultChart: ChartDefaultsSchema.optional(),
  data: PlotSchema.shape.data.describe('Unique external dataset reference'),
  dataExecution: PlotSchema.shape.dataExecution,
  layout: ChartLayoutSchema.optional(),
  coordinate: PlotSchema.shape.coordinate,
  plotExtension: ChartPlotExtensionSchema.optional(),
}).describe('Shared Chart Source fields composed with a family discriminator and an exact recipe.');

/** 内部 erased Source shell schema；不参与最终 Source parse */
const ChartSourceShellSchema = strictObject({
  ...ChartSourceFieldsSchema.shape,
  type: NonBlankStringSchema.describe('Registered Chart family discriminator'),
  recipe: ChartRecipeShellSchema,
}).describe('Common strict Chart Source shell before a recipe-specific schema is selected');

/**
 * 精确 recipe schema 组装所用的 root shape
 * @template TFamily Chart family 判别字段的字面量类型
 * @template TRecipe 校验具体 chartType recipe 的 schema 类型
 */
export type ChartSourceShape<TFamily extends string, TRecipe extends ZodType> = typeof ChartSourceFieldsSchema.shape & {
  /** 校验具体 Chart family 字面量的 schema */
  type: ZodLiteral<TFamily>;
  /** 校验具体 chartType recipe 的 schema */
  recipe: TRecipe;
};

/**
 * 按指定 family 与精确配方 schema 创建严格的 Chart Source schema，并校验根级 `coordinate` 与 `plotExtension.composition` 互斥
 * @template TFamily Chart family 判别字段的字面量类型
 * @template TRecipe 校验具体 chartType recipe 的 schema 类型
 * @param family 稳定的 Chart family 字面量
 * @param recipe 具体 chartType 对应的配方校验 schema
 * @returns 完整的严格 Chart Source schema
 */
export const createChartSourceSchema = <TFamily extends string, TRecipe extends ZodType>(
  family: TFamily,
  recipe: TRecipe,
): ZodObject<ChartSourceShape<TFamily, TRecipe>> => {
  return strictObject({
    ...ChartSourceFieldsSchema.shape,
    type: literal(family).describe('Stable Chart family discriminator'),
    recipe,
  }).superRefine((source, context) => {
    if (source.coordinate !== undefined && source.plotExtension?.composition !== undefined) {
      context.addIssue({
        code: 'custom',
        path: ['plotExtension', 'composition'],
        message: 'Chart Source cannot contain both root coordinate and Plot composition extension',
      });
    }
  });
};

type IRChartSourceShell = ZodInfer<typeof ChartSourceShellSchema>;

/**
 * Chart Source IR 的通用外壳类型
 * @description 运行时仍由各 chartType 的精确 schema 执行严格校验，此外壳类型用于跨类型解析与注册表边界
 */
export type IRChartSource = Omit<IRChartSourceShell, 'recipe'> &
  Readonly<{
    /** 经具体 chartType schema 校验的字段映射、属性与有序图元声明 */
    recipe: Readonly<{
      /** 全局唯一的配方标识 */
      chartType: string;
      /** 经具体 chartType schema 校验的字段映射集合 */
      encodings: Readonly<Record<string, unknown>>;
      /** 当前配方的常量视觉与行为属性 */
      properties?: JsonObject;
      /** 当前配方允许的有序作者侧 Chart mark 列表 */
      marks?: ReadonlyArray<JsonObject>;
      /** 具体配方扩展的其他已校验字段 */
      [key: string]: unknown;
    }>;
  }>;
