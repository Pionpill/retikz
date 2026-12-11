import { Side } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { LayoutAlignment } from '@retikz/layout';
import { SurfaceSchema } from '@retikz/standard/presentation';
import { enum as zodEnum, strictObject } from 'zod';
import type { infer as ZodInfer } from 'zod';

/** Diagram Frame 的字段契约，供完整 Frame 与 defaults 片段复用 */
export const DiagramFrameBaseSchema = strictObject({
  legendPosition: zodEnum(Side).optional().describe('Physical side where the explicit Legend is docked.'),
  legendAlign: zodEnum([LayoutAlignment.Start, LayoutAlignment.Center, LayoutAlignment.End])
    .optional()
    .describe('Legend alignment along the tangent axis of its docking side.'),
  titleDescriptionGap: NonNegativeNumberSchema.optional().describe(
    'Physical gap between title and description when both regions exist.',
  ),
  headingMainGap: NonNegativeNumberSchema.optional().describe(
    'Physical gap between the non-empty heading and main drawing region.',
  ),
  drawingLegendGap: NonNegativeNumberSchema.optional().describe(
    'Physical gap between the drawing core and an explicit Legend.',
  ),
  padding: SurfaceSchema.shape.padding
    .unwrap()
    .optional()
    .describe('Standard Surface padding input for the complete Diagram.'),
  background: SurfaceSchema.shape.background.describe('Standard Surface background for the complete Diagram.'),
  border: SurfaceSchema.shape.border.describe('Standard Surface border for the complete Diagram.'),
  cornerRadius: SurfaceSchema.shape.cornerRadius
    .unwrap()
    .optional()
    .describe('Standard Surface corner radius for the complete Diagram.'),
  overflow: SurfaceSchema.shape.overflow.unwrap().optional().describe('Standard Surface content overflow policy.'),
});

/** Diagram Frame 持久化片段 schema */
export const DiagramFrameSchema = DiagramFrameBaseSchema.refine(value => Object.keys(value).length > 0, {
  message: 'Diagram frame must contain at least one field.',
}).describe('Diagram instance-level arrangement, spacing, and Surface overrides.');

/** Diagram Frame 持久化 IR */
export type IRDiagramFrame = ZodInfer<typeof DiagramFrameSchema>;
