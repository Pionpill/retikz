import { GraphicElementOpacitySchema, TextLayoutSchema, TextVisualSchema, TextBlockSchema } from '@retikz/core';
import type { infer as ZodInfer } from 'zod';
import { strictObject } from 'zod';

/** 图表展示区域文本的视觉样式覆盖 schema */
export const ChartPresentationStyleSchema = strictObject({
  ...TextVisualSchema.shape,
  ...GraphicElementOpacitySchema.shape,
}).describe('Chart presentation text style overrides');

/** 图表展示区域文本的排版布局覆盖 schema */
export const ChartPresentationLayoutSchema = strictObject({ ...TextLayoutSchema.shape }).describe(
  'Chart presentation text layout overrides',
);

/** 图表单个展示区域（含文本内容与可选样式、排版）的校验 schema */
export const ChartPresentationRegionSchema = strictObject({
  text: TextBlockSchema.describe('Presentation text content'),
  style: ChartPresentationStyleSchema.optional().describe('Direct visual style for this existing presentation region'),
  layout: ChartPresentationLayoutSchema.optional().describe('Direct layout for this existing presentation region'),
}).describe('One existing Chart presentation region');

/** 图表单个展示区域的稀疏默认样式与排版 schema */
export const ChartPresentationRegionDefaultsSchema = strictObject({
  style: ChartPresentationStyleSchema.optional().describe('Default visual style for an existing presentation region'),
  layout: ChartPresentationLayoutSchema.optional().describe('Default layout for an existing presentation region'),
}).describe('Sparse defaults for an existing Chart presentation region');

/** 图表展示区域（`title`、`subtitle`、`note`、`source`）的校验 schema，按固定顺序渲染 */
export const ChartPresentationSchema = strictObject({
  title: ChartPresentationRegionSchema.optional().describe('Optional title slot'),
  subtitle: ChartPresentationRegionSchema.optional().describe('Optional subtitle slot'),
  note: ChartPresentationRegionSchema.optional().describe('Optional note slot'),
  source: ChartPresentationRegionSchema.optional().describe('Optional source slot'),
}).describe('Fixed Chart presentation slots resolved in title, subtitle, plot, note, source order');

/** 图表展示区域各槽位的稀疏默认样式与排版 schema */
export const ChartPresentationDefaultsSchema = strictObject({
  title: ChartPresentationRegionDefaultsSchema.optional().describe('Title defaults applied only when title exists'),
  subtitle: ChartPresentationRegionDefaultsSchema.optional().describe(
    'Subtitle defaults applied only when subtitle exists',
  ),
  note: ChartPresentationRegionDefaultsSchema.optional().describe('Note defaults applied only when note exists'),
  source: ChartPresentationRegionDefaultsSchema.optional().describe('Source defaults applied only when source exists'),
}).describe('Sparse defaults for existing Chart presentation slots');

/** 图表展示区域配置的 IR 类型 */
export type IRChartPresentation = ZodInfer<typeof ChartPresentationSchema>;

/** 图表单个展示区域配置的 IR 类型 */
export type IRChartPresentationRegion = ZodInfer<typeof ChartPresentationRegionSchema>;

/** 图表展示区域稀疏默认配置的 IR 类型 */
export type IRChartPresentationDefaults = ZodInfer<typeof ChartPresentationDefaultsSchema>;
