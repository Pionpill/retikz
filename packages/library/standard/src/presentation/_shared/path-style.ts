import {
  DrawableInstanceSchema,
  GraphicColorSchema,
  GraphicFillSchema,
  GraphicOpacitySchema,
  PathFillSchema,
  PathStrokeSchema,
} from '@retikz/core';
import { strictObject } from 'zod';
import type { infer as ZodInfer } from 'zod';

/** Standard presentation composite 复用的开放 Path 描边样式 */
export const StandardPathStrokeStyleSchema = strictObject({
  ...GraphicColorSchema.shape,
  ...GraphicOpacitySchema.shape,
  ...PathStrokeSchema.shape,
  zIndex: DrawableInstanceSchema.shape.zIndex,
}).describe('Standard presentation stroke style composed from Core graphic and path fragments.');

/** Standard presentation composite 复用的闭合 Path 边框样式 */
export const StandardPathBorderStyleSchema = strictObject({
  ...StandardPathStrokeStyleSchema.shape,
  ...GraphicFillSchema.shape,
  ...PathFillSchema.shape,
}).describe('Standard presentation border style composed from Core graphic, stroke, and fill fragments.');

/** Standard presentation composite 复用的 Path 描边样式 */
export type IRStandardPathStrokeStyle = ZodInfer<typeof StandardPathStrokeStyleSchema>;

/** Standard presentation composite 复用的 Path 边框样式 */
export type IRStandardPathBorderStyle = ZodInfer<typeof StandardPathBorderStyleSchema>;
