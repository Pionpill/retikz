import { CssColorSchema, PaintValueSchema, ShapeValueSchema } from '@retikz/core';
import { NonBlankStringSchema, NonNegativeNumberSchema } from '@retikz/foundation';
import { array, boolean, literal, number, strictObject, union } from 'zod';
import type { infer as ZodInfer } from 'zod';

import {
  AxisGridLineStyleSchema,
  AxisLineStyleSchema,
  AxisTickLabelLayoutSchema,
  AxisTickMarkSchema,
  AxisTitlePaddingSchema,
  GuideTextStyleSchema,
  GuideLineStyleSchema,
  LegendGuideStyleSchema,
} from '../guide';
import { ColorSchemeNameSchema } from '../scale';
import type {
  PlotAxisRuleSourceRecordSchema,
  PlotDefaultsSourceRecordSchema,
  PlotPaletteResolutionSchema,
  PlotThemeResolutionSchema,
} from './inspection';
import type { PlotAxisRuleSchema, PlotAxisRuleSelectorSchema, PlotAxisRulesSchema } from './token-rule';

/** 校验 Plot 数据着色使用的非空有序 CSS 颜色调色板 */
export const PlotColorPaletteSchema = array(CssColorSchema).min(1).describe('Non-empty ordered Plot color palette');

/** 校验 Plot 形状分类通道使用的非空有序形状调色板 */
export const PlotShapePaletteSchema = array(ShapeValueSchema).min(1).describe('Non-empty ordered Plot shape palette');

const PlotAxisTicksDefaultsSchema = strictObject({
  mark: AxisTickMarkSchema.optional().describe('Axis tick mark visual default'),
}).describe(
  'Plot Source defaults for axis tick marks. Tick source and density are guide semantics and are not accepted here',
);

const PlotAxisTickLabelsDefaultsSchema = union([
  literal(false),
  strictObject({
    gap: NonNegativeNumberSchema.optional().describe('Default gap between tick end and tick label center'),
    rotate: number().optional().describe('Default tick label rotation in degrees around the label center'),
    anchor: NonBlankStringSchema.optional().describe('Default semantic anchor hint for tick labels'),
    layout: AxisTickLabelLayoutSchema.optional().describe('Default tick label adaptive layout strategy'),
    ...GuideTextStyleSchema.shape,
  }),
]).describe('Plot Source defaults for axis tick labels. Tick label format is guide semantics and is not accepted here');

const PlotAxisTitleDefaultsSchema = union([
  literal(false),
  strictObject({
    padding: AxisTitlePaddingSchema.optional().describe('Default padding from tick labels to axis title center'),
    rotate: number().optional().describe('Default axis title rotation in degrees around the title center'),
    ...GuideTextStyleSchema.shape,
  }),
]).describe('Plot Source defaults for axis title visibility and visual style. Title text stays on the axis guide root');

const PlotAxisGridDefaultsSchema = strictObject({
  ...AxisGridLineStyleSchema.shape,
  includeDomain: boolean()
    .optional()
    .describe('Whether enabled major grid lines include effective scale-domain endpoints'),
}).describe('Plot Source defaults for major axis grid visibility, line style, and domain endpoint inclusion');

/** 校验 Plot 坐标轴稀疏视觉默认片段 */
export const PlotAxisDefaultsSchema = strictObject({
  line: union([literal(false), AxisLineStyleSchema])
    .optional()
    .describe('Default style for existing axis baselines; false hides them by default'),
  ticks: PlotAxisTicksDefaultsSchema.optional().describe('Default visual style for existing axis tick marks'),
  tickLabels: PlotAxisTickLabelsDefaultsSchema.optional().describe(
    'Default visual style for existing axis tick labels',
  ),
  title: PlotAxisTitleDefaultsSchema.optional().describe(
    'Default visibility and visual style for existing axis titles',
  ),
  grid: union([literal(false), PlotAxisGridDefaultsSchema])
    .optional()
    .describe('Default visibility and visual style for existing axis grids'),
}).describe('Sparse Plot Source defaults for existing Axis visuals');

/** 校验 Plot 颜色与形状调色板稀疏默认片段 */
export const PlotPaletteDefaultsSchema = strictObject({
  categorical: PlotColorPaletteSchema.optional().describe('Default categorical color palette'),
  series: PlotColorPaletteSchema.optional().describe('Default mark-series color palette'),
  sequential: ColorSchemeNameSchema.optional().describe('Default sequential color scheme name'),
  diverging: ColorSchemeNameSchema.optional().describe('Default diverging color scheme name'),
  shape: PlotShapePaletteSchema.optional().describe('Default categorical shape palette'),
}).describe('Sparse Plot Source palette defaults');

/** 校验 Plot 绘图区边框线样式 */
export const PlotAreaBorderSchema = GuideLineStyleSchema.pick({
  stroke: true,
  strokeWidth: true,
  drawOpacity: true,
}).describe('Plot area border line style');

/** 校验 Plot 绘图区视觉默认片段 */
export const PlotAreaDefaultsSchema = strictObject({
  fill: PaintValueSchema.optional().describe('Plot area background fill'),
  border: union([literal(false), PlotAreaBorderSchema])
    .optional()
    .describe('Plot area outline; false disables an inherited border'),
}).describe('Sparse Plot Source defaults for the plot area');

/** 校验 Plot 引导元素全局排版视觉默认片段 */
export const PlotTypographyDefaultsSchema = strictObject({
  ...GuideTextStyleSchema.shape,
  textColor: CssColorSchema.optional().describe('Global guide foreground master color'),
}).describe('Sparse Plot Source defaults for guide typography');

/** 校验 Plot 稀疏视觉默认配置，复用正式 Plot 字段路径 */
export const PlotDefaultsSchema = strictObject({
  plotArea: PlotAreaDefaultsSchema.optional().describe('Plot area visual defaults'),
  typography: PlotTypographyDefaultsSchema.optional().describe('Global guide typography defaults'),
  axis: PlotAxisDefaultsSchema.optional().describe('Axis visual defaults for existing axes'),
  legend: LegendGuideStyleSchema.optional().describe('Legend visual defaults for existing legends'),
  palette: PlotPaletteDefaultsSchema.optional().describe('Color and shape palette defaults'),
}).describe('Sparse Plot Source defaults for existing Plot visuals');

/** Plot 绘图区视觉默认配置 */
export type IRPlotAreaDefaults = ZodInfer<typeof PlotAreaDefaultsSchema>;

/** Plot 坐标轴视觉默认配置 */
export type IRPlotAxisDefaults = ZodInfer<typeof PlotAxisDefaultsSchema>;

/** Plot 调色板视觉默认配置 */
export type IRPlotPaletteDefaults = ZodInfer<typeof PlotPaletteDefaultsSchema>;

/** Plot 引导元素全局排版视觉默认配置 */
export type IRPlotTypographyDefaults = ZodInfer<typeof PlotTypographyDefaultsSchema>;

/** Plot 数据着色使用的有序 CSS 颜色调色板 */
export type IRPlotColorPalette = ZodInfer<typeof PlotColorPaletteSchema>;

/** Plot 形状分类通道使用的有序形状调色板 */
export type IRPlotShapePalette = ZodInfer<typeof PlotShapePaletteSchema>;

/** Plot 稀疏视觉默认配置 */
export type IRPlotDefaults = ZodInfer<typeof PlotDefaultsSchema>;

/** Plot 坐标轴规则的维度选择器 */
export type IRPlotAxisRuleSelector = ZodInfer<typeof PlotAxisRuleSelectorSchema>;

/** 按坐标轴维度应用的有序 Plot 视觉规则 */
export type IRPlotAxisRule = ZodInfer<typeof PlotAxisRuleSchema>;

/** 有序 Plot 坐标轴规则列表 */
export type IRPlotAxisRules = ZodInfer<typeof PlotAxisRulesSchema>;

/** 解析检查结果中保留的单个 Plot 默认值来源记录 */
export type IRPlotDefaultsSourceRecord = ZodInfer<typeof PlotDefaultsSourceRecordSchema>;

/** 解析检查结果中保留的单个 Plot 坐标轴规则来源记录 */
export type IRPlotAxisRuleSourceRecord = ZodInfer<typeof PlotAxisRuleSourceRecordSchema>;

/** 经主题级联解析后的完整 Plot 调色板 */
export type IRPlotPaletteResolution = ZodInfer<typeof PlotPaletteResolutionSchema>;

/** Plot 主题默认值的解析与检查结果 */
export type IRPlotThemeResolution = ZodInfer<typeof PlotThemeResolutionSchema>;
