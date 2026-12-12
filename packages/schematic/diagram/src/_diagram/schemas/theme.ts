import { strictObject } from 'zod';
import type { infer as ZodInfer } from 'zod';

import { DiagramFrameBaseSchema } from './frame';
import { DiagramPresentationTextSchema } from './presentation';

/** 校验 Diagram 默认配置中支持主题化的外框字段 */
const DiagramDefaultsFrameSchema = DiagramFrameBaseSchema.pick({
  padding: true,
  titleDescriptionGap: true,
  headingMainGap: true,
  drawingLegendGap: true,
  background: true,
  border: true,
  cornerRadius: true,
}).describe('Sparse Diagram frame defaults without Legend placement or overflow.');

/** 校验 Diagram 默认配置中的标题或说明块级文本样式与排版字段 */
export const DiagramDefaultsPresentationTextSchema = DiagramPresentationTextSchema.omit({ text: true }).describe(
  'Sparse Diagram presentation text defaults without content.',
);

/** 校验 Diagram 默认配置中的标题与说明外观字段 */
const DiagramDefaultsPresentationSchema = strictObject({
  title: DiagramDefaultsPresentationTextSchema.optional().describe('Optional title text defaults.'),
  description: DiagramDefaultsPresentationTextSchema.optional().describe('Optional description text defaults.'),
}).describe('Sparse Diagram presentation defaults without region content.');

/** 校验 Diagram 外框与展示区的稀疏默认配置片段 */
export const DiagramDefaultsSchema = strictObject({
  frame: DiagramDefaultsFrameSchema.optional().describe('Optional Diagram frame defaults.'),
  presentation: DiagramDefaultsPresentationSchema.optional().describe('Optional Diagram presentation defaults.'),
}).describe('Sparse Diagram defaults using the formal Presentation and Frame Source paths.');

/** Diagram 默认配置中的单块文本外观片段 */
export type IRDiagramDefaultsPresentationText = ZodInfer<typeof DiagramDefaultsPresentationTextSchema>;

/** Diagram 外框与展示区的稀疏默认配置 */
export type IRDiagramDefaults = ZodInfer<typeof DiagramDefaultsSchema>;
