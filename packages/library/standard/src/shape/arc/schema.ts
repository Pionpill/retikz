import { TargetSchema, PathLabelSchema } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { enum as zodEnum, literal, strictObject, union } from 'zod';
import type { input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';
import { ShapePathSchema, ShapeAnglesSchema, hasRequiredShapeAngles, ShapeRadiusAxesSchema } from '../_shared';
import type { RequiredShapeAngles } from '../_shared';

const arcRadiusSchema = union([NonNegativeNumberSchema, ShapeRadiusAxesSchema]);

const arcCloseSchema = zodEnum(['open', 'chord', 'sector'])
  .default('open')
  .describe('Arc closure: open, chord, or sector.');

/** Arc 的持久化几何契约 */
export const ArcSchema = strictObject({
  ...ShapePathSchema.shape,
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  type: literal('arc').describe('Composite type for the arc shape.'),
  center: TargetSchema.describe('Arc center target.'),
  radius: arcRadiusSchema.describe('Radius in user units; an object specifies the two ellipse axes.'),
  ...ShapeAnglesSchema.shape,
  close: arcCloseSchema,
  label: PathLabelSchema.optional(),
})
  .refine(hasRequiredShapeAngles, { path: ['startAngle'], message: 'Supply exactly two angle fields.' })
  .describe('Semantic circular or elliptical arc; lowered to a Core Stroke Path.');

/** 持久化的 Arc 形状 */
export type IRArc = ZodInput<typeof ArcSchema> & RequiredShapeAngles;
