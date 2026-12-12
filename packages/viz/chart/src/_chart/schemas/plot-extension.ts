import { PlotSchema } from '@retikz/plot';
import type { infer as ZodInfer, ZodObject, ZodOptional } from 'zod';
import { strictObject } from 'zod';

/** Chart 中显式补充 Plot 级配置（变换、比例尺、默认样式、组合、图元、引导元素等）的校验 schema */
export const ChartPlotExtensionSchema: ZodObject<{
  transform: typeof PlotSchema.shape.transform;
  scales: ZodOptional<typeof PlotSchema.shape.scales>;
  defaultPlot: typeof PlotSchema.shape.defaultPlot;
  plotRules: typeof PlotSchema.shape.plotRules;
  composition: typeof PlotSchema.shape.composition;
  marks: ZodOptional<typeof PlotSchema.shape.marks>;
  guides: typeof PlotSchema.shape.guides;
  meta: typeof PlotSchema.shape.meta;
}> = strictObject({
  transform: PlotSchema.shape.transform,
  scales: PlotSchema.shape.scales.optional(),
  defaultPlot: PlotSchema.shape.defaultPlot,
  plotRules: PlotSchema.shape.plotRules,
  composition: PlotSchema.shape.composition,
  marks: PlotSchema.shape.marks.optional(),
  guides: PlotSchema.shape.guides,
  meta: PlotSchema.shape.meta,
}).describe('Optional explicit Plot refinement; recipe-generated Plot state is never stored here');

/** Chart 中 Plot 扩展配置片段的 IR 类型 */
export type IRChartPlotExtension = ZodInfer<typeof ChartPlotExtensionSchema>;
