import {
  BlendMode,
  CssColorSchema,
  DropShadowSchema,
  PathLineCapSchema,
  PathLineJoinSchema,
  ShadowPreset,
  StrokeDashPatternSchema,
  GraphicOpacityValueSchema,
  StrokeWidthSchema,
} from '@retikz/core';
import { NonBlankStringSchema } from '@retikz/foundation';
import { PathPropertiesSchema } from '@retikz/plot';
import type { infer as ZodInfer } from 'zod';
import { array, boolean, enum as zodEnum, literal, strictObject, union } from 'zod';

import { ChartRecipeGuidesSchema, createChartSourceSchema } from '../../_chart/schemas';
import { PointAutoPaddingSchema, PointPositionDomainPaddingSchema, PointPropertiesSchema } from '../_shared';
import { ChartFamily, ChartType } from '../constants';
import { ConnectedScatterChartEncodingsSchema } from './encoding-schema';

/** 连接散点图中观测点成员的常量视觉属性 schema */
export const ConnectedScatterPointPropertiesSchema = PointPropertiesSchema.omit({ zIndex: true }).describe(
  'Connected Scatter Point constant properties without zIndex',
);

/** 连接散点中的路径成员常量 */
export const ConnectedScatterPathPropertiesSchema = strictObject({
  /** 相邻观测点的连接方式，省略时使用直线 */
  curve: PathPropertiesSchema.shape.curve,
  stroke: CssColorSchema.optional(),
  strokeWidth: StrokeWidthSchema.optional(),
  opacity: GraphicOpacityValueSchema.optional(),
  lineCap: PathLineCapSchema.optional(),
  lineJoin: PathLineJoinSchema.optional(),
  dashPattern: StrokeDashPatternSchema.optional(),
  shadow: union([zodEnum(ShadowPreset), DropShadowSchema]).optional(),
  blendMode: zodEnum(BlendMode).optional(),
  connectNulls: PathPropertiesSchema.shape.connectNulls,
}).describe('Connected Scatter open Path constant properties');

/** 连接散点标记的作者侧成员属性 */
const ConnectedScatterMarkPropertiesSchema = strictObject({
  autoPadding: PointAutoPaddingSchema.optional(),
  point: ConnectedScatterPointPropertiesSchema.optional(),
  path: ConnectedScatterPathPropertiesSchema.optional(),
}).describe('Connected Scatter member properties');

/** 连接散点配方的属性 schema */
export const ConnectedScatterChartPropertiesSchema = ConnectedScatterMarkPropertiesSchema.extend({
  /**
   * 序列与点线的配色策略：`series` 点线同色，`mark` 点线分别取相邻调色板颜色，`muted` 共享序列色并默认将连线描边透明度设为 `0.6`
   * @default 'series'
   */
  colorMode: zodEnum(['series', 'mark', 'muted'])
    .default('series')
    .optional()
    .describe(
      'Color allocation: series shares point/path colors (default); mark assigns consecutive palette colors to each series point and path; muted shares series colors and defaults path.opacity.stroke to 0.6 without changing points',
    ),
  autoPadding: PointAutoPaddingSchema.optional(),
  domainPadding: PointPositionDomainPaddingSchema.optional(),
}).describe('Connected Scatter recipe properties');

/** 连接散点标记的作者侧字段直接覆盖 */
export const ConnectedScatterMarkEncodingsSchema = strictObject({
  x: NonBlankStringSchema.optional(),
  y: NonBlankStringSchema.optional(),
  order: NonBlankStringSchema.optional(),
}).describe('Connected Scatter authored mark direct encodings');

/** 连接散点标记的作者侧载荷 */
export const ConnectedScatterChartMarkSchema = strictObject({
  kind: literal(ChartType.ConnectedScatter),
  override: boolean().optional(),
  encodings: ConnectedScatterMarkEncodingsSchema.optional(),
  properties: ConnectedScatterMarkPropertiesSchema.optional(),
}).describe('Connected Scatter Chart mark payload');

/** 连接散点配方的封装结构 */
export const ConnectedScatterChartRecipeSchema = strictObject({
  chartType: literal(ChartType.ConnectedScatter),
  encodings: ConnectedScatterChartEncodingsSchema,
  properties: ConnectedScatterChartPropertiesSchema.optional(),
  guides: ChartRecipeGuidesSchema.optional(),
  marks: array(ConnectedScatterChartMarkSchema).optional(),
}).describe('Connected Scatter Chart recipe payload');

/** 校验连接散点图精确输入结构的 schema */
export const ConnectedScatterChartSchema = createChartSourceSchema(
  ChartFamily.Point,
  ConnectedScatterChartRecipeSchema,
).describe('Connected Scatter Chart Source IR');

/** 连接散点图的精确输入 IR */
export type IRConnectedScatterChart = ZodInfer<typeof ConnectedScatterChartSchema>;

/** Connected Scatter recipe 字段映射 */
export type IRConnectedScatterChartEncodings = ZodInfer<typeof ConnectedScatterChartEncodingsSchema>;

/** Connected Scatter Point member 常量属性 */
export type IRConnectedScatterPointProperties = ZodInfer<typeof ConnectedScatterPointPropertiesSchema>;

/** Connected Scatter Path member 常量属性 */
export type IRConnectedScatterPathProperties = ZodInfer<typeof ConnectedScatterPathPropertiesSchema>;

/** 连接散点图配方的视觉与行为属性 IR */
export type IRConnectedScatterChartProperties = ZodInfer<typeof ConnectedScatterChartPropertiesSchema>;

/** 连接散点标记的作者侧 IR */
export type IRConnectedScatterMark = ZodInfer<typeof ConnectedScatterChartMarkSchema>;
