import { GraphicElementOpacitySchema, NodeSchema, TextBlockSchema } from '@retikz/core';
import { LegendSchema } from '@retikz/standard/presentation';
import { strictObject } from 'zod';
import type { infer as ZodInfer } from 'zod';

/** 校验图示标题或说明区域的块级文本样式覆盖 */
const DiagramPresentationTextStyleSchema = strictObject({
  textColor: NodeSchema.shape.style.unwrap().shape.textColor,
  font: NodeSchema.shape.style.unwrap().shape.font,
  opacity: GraphicElementOpacitySchema.shape.opacity,
}).describe('Block-level style overrides for one Diagram presentation text region.');

/** 校验图示标题或说明区域的块级文本排版覆盖 */
const DiagramPresentationTextLayoutSchema = strictObject({
  textAlign: NodeSchema.shape.layout.unwrap().shape.textAlign,
  lineHeight: NodeSchema.shape.layout.unwrap().shape.lineHeight,
  maxTextWidth: NodeSchema.shape.layout.unwrap().shape.maxTextWidth,
}).describe('Block-level layout overrides for one Diagram presentation text region.');

/** 校验图示标题或说明文本区，包含内容与可选的块级样式及排版覆盖 */
export const DiagramPresentationTextSchema = strictObject({
  text: TextBlockSchema.describe('Required Core TextBlock used as the presentation region content.'),
  style: DiagramPresentationTextStyleSchema.optional().describe('Optional text region style overrides.'),
  layout: DiagramPresentationTextLayoutSchema.optional().describe('Optional text region layout overrides.'),
}).describe('Diagram presentation text region with content and block-level formatting.');

/** 校验图示展示区配置（标题、说明与显式图例），至少包含一个区域 */
export const DiagramPresentationSchema = strictObject({
  title: DiagramPresentationTextSchema.optional().describe('Optional title text region.'),
  description: DiagramPresentationTextSchema.optional().describe('Optional description text region.'),
  legend: LegendSchema.optional().describe('Optional explicit Standard Legend shown beside the drawing core.'),
})
  .refine(value => Object.keys(value).length > 0, { message: 'Diagram presentation must contain at least one region.' })
  .describe('Diagram presentation regions outside a concrete drawing core.');

/** 可 JSON 序列化的图示文本区配置（标题或说明） */
export type IRDiagramPresentationText = ZodInfer<typeof DiagramPresentationTextSchema>;

/** 可 JSON 序列化的图示展示区配置 */
export type IRDiagramPresentation = ZodInfer<typeof DiagramPresentationSchema>;
