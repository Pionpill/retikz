import {
  BoxSpacingSchema,
  CssColorSchema,
  GraphicOpacityValueSchema,
  ShapeNameSchema,
  StrokeDashPatternSchema,
  StrokeWidthSchema,
} from '@retikz/core';
import {
  JsonObjectSchema,
  NonBlankStringSchema,
  NonNegativeNumberSchema,
  PositiveNumberSchema,
} from '@retikz/foundation';
import { MarkNodeLabelListSchema, PlotDomainPaddingKind, PointAutoPaddingSchema } from '@retikz/plot';
import type { infer as ZodInfer, ZodType } from 'zod';
import { boolean, discriminatedUnion, literal, number, strictObject, union, enum as zodEnum } from 'zod';

export { PointAutoPaddingSchema } from '@retikz/plot';

const pointPositionDomainPaddingFields = Object.keys(BoxSpacingSchema.shape);

const PointPositionDomainPaddingRangeSchema = strictObject({
  kind: literal(PlotDomainPaddingKind.Range).optional().describe('Domain padding unit; omitted means range'),
  ...BoxSpacingSchema.shape,
});

/** 复用间距字段并将比例限制在 1 以下 */
const createRatioSpacingSchema = (field: keyof typeof BoxSpacingSchema.shape) =>
  BoxSpacingSchema.shape[field].unwrap().lt(1).optional();

const PointPositionDomainPaddingObjectSchema = discriminatedUnion('kind', [
  PointPositionDomainPaddingRangeSchema,
  PointPositionDomainPaddingRangeSchema.extend({
    kind: literal(PlotDomainPaddingKind.Ratio).describe('Domain padding measured as a source-domain-span ratio'),
    default: createRatioSpacingSchema('default'),
    x: createRatioSpacingSchema('x'),
    y: createRatioSpacingSchema('y'),
    left: createRatioSpacingSchema('left'),
    right: createRatioSpacingSchema('right'),
    top: createRatioSpacingSchema('top'),
    bottom: createRatioSpacingSchema('bottom'),
  }),
])
  .refine(value => pointPositionDomainPaddingFields.some(field => value[field as keyof typeof value] !== undefined), {
    message: 'at least one position domain padding value is required',
  })
  .meta({ description: BoxSpacingSchema.description });

/** 校验位置尺度的共享或按轴分别设置的连续定义域留白 */
export const PointPositionDomainPaddingSchema = union([
  NonNegativeNumberSchema,
  PointPositionDomainPaddingObjectSchema,
]).describe('Shared or per-role continuous position domain padding');

/**
 * 点图作者侧图元可选的字段绑定覆盖 schema
 * @description 省略的通道自动继承当前配方的字段映射
 */
export const PointMarkEncodingSchema = strictObject({
  x: NonBlankStringSchema.optional().describe('Optional horizontal position field override'),
  y: NonBlankStringSchema.optional().describe('Optional vertical position field override'),
  color: NonBlankStringSchema.optional().describe('Optional color field override'),
  size: NonBlankStringSchema.optional().describe('Optional size field override'),
  opacity: NonBlankStringSchema.optional().describe('Optional opacity field override'),
  shape: NonBlankStringSchema.optional().describe('Optional shape field override'),
}).describe('Point Chart mark field-bound encodings');

/** 不含 `size` 通道的点图作者侧图元字段绑定 schema */
export const PointMarkEncodingWithoutSizeSchema = PointMarkEncodingSchema.omit({ size: true }).describe(
  'Point Chart mark field-bound encodings without size',
);

/**
 * 点图常量视觉与布局属性 schema
 * @description 仅接收常量值，数据驱动的字段映射应配置在 `encodings` 中
 */
export const PointPropertiesSchema = strictObject({
  autoPadding: PointAutoPaddingSchema.optional(),
  color: CssColorSchema.optional().describe('Constant point color'),
  textColor: CssColorSchema.optional().describe('Constant point text color'),
  size: NonNegativeNumberSchema.optional().describe('Constant point radius'),
  shape: ShapeNameSchema.optional().describe('Constant point shape'),
  fill: union([CssColorSchema, JsonObjectSchema]).optional().describe('Constant point fill paint'),
  stroke: union([CssColorSchema, JsonObjectSchema]).optional().describe('Constant point stroke paint'),
  strokeWidth: StrokeWidthSchema.optional().describe('Constant point stroke width'),
  opacity: GraphicOpacityValueSchema.optional().describe('Constant point opacity'),
  rotate: number().optional().describe('Constant point rotation'),
  minimumSize: union([NonNegativeNumberSchema, JsonObjectSchema]).optional(),
  zIndex: number().int().optional().describe('Constant point drawing order'),
  align: zodEnum(['start', 'middle', 'end']).optional().describe('Constant point text alignment'),
  lineHeight: PositiveNumberSchema.optional().describe('Constant point line height'),
  maxTextWidth: PositiveNumberSchema.optional().describe('Constant point maximum text width'),
  cornerRadius: NonNegativeNumberSchema.optional().describe('Constant point corner radius'),
  scale: union([number(), JsonObjectSchema]).optional().describe('Constant point scale'),
  padding: union([NonNegativeNumberSchema, JsonObjectSchema]).optional(),
  margin: union([NonNegativeNumberSchema, JsonObjectSchema]).optional(),
  dashed: boolean().optional(),
  dotted: boolean().optional(),
  dashPattern: StrokeDashPatternSchema.optional(),
  font: JsonObjectSchema.optional(),
  boundary: union([JsonObjectSchema, boolean()]).optional(),
  shadow: union([NonBlankStringSchema, JsonObjectSchema]).optional(),
  blendMode: NonBlankStringSchema.optional(),
  dx: number().optional(),
  dy: number().optional(),
  label: MarkNodeLabelListSchema.optional(),
}).describe('Point Chart constant properties');

/** 不含常量 `size` 字段的点图属性 schema */
export const PointPropertiesWithoutSizeSchema = PointPropertiesSchema.omit({ size: true }).describe(
  'Point Chart constant properties without size',
);

/**
 * 为具体点图 `chartType` 创建精确的作者侧图元校验 schema
 * @template TKind mark `kind` 判别字段的字面量类型
 * @template TEncodingsSchema 校验该 mark 字段映射覆盖的 schema 类型
 * @template TPropertiesSchema 校验该 mark 常量属性的 schema 类型
 * @param kind 图元 `kind` 字面量
 * @param encodingsSchema 图元字段映射覆盖 schema
 * @param propertiesSchema 图元常量属性 schema
 * @returns 严格对象形式的作者侧图元 schema
 */
export const createPointChartMarkSchema = <
  TKind extends string,
  TEncodingsSchema extends ZodType,
  TPropertiesSchema extends ZodType,
>(
  kind: TKind,
  encodingsSchema: TEncodingsSchema,
  propertiesSchema: TPropertiesSchema,
) =>
  strictObject({
    kind: literal(kind),
    override: boolean().optional().describe('Whether to replace the built-in semantic mark group with this kind'),
    encodings: encodingsSchema.optional(),
    properties: propertiesSchema.optional(),
  });

/** 点图自动留白配置类型 */
export type IRPointAutoPadding = ZodInfer<typeof PointAutoPaddingSchema>;

/** 点图常量视觉属性类型 */
export type IRPointProperties = ZodInfer<typeof PointPropertiesSchema>;

/** 点图位置轴连续定义域留白配置类型 */
export type IRPointPositionDomainPadding = ZodInfer<typeof PointPositionDomainPaddingSchema>;
