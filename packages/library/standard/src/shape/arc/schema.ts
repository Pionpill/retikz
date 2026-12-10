import { TargetSchema, PathLabelSchema } from '@retikz/core';
import { literal, strictObject } from 'zod';
import type { input as ZodInput } from 'zod';

import {
  ShapePathSchema,
  ShapeAnglesSchema,
  hasRequiredShapeAngles,
  ShapeRadiusSchema,
  ShapeArcCloseSchema,
} from '../shared';
import type { RequiredShapeAngles, ShapeSource } from '../shared';

/** Arc 的持久化几何契约 */
export const ArcSchema = strictObject({
  ...ShapePathSchema.shape,
  namespace: literal('standard').describe('Composite namespace for Standard drawing capabilities.'),
  type: literal('arc').describe('Composite type for the arc shape.'),
  center: TargetSchema.describe('Shape center; coordinate forms depend on the chosen geometry branch.'),
  radius: ShapeRadiusSchema.describe('Radius in user units; an object specifies the two ellipse axes.'),
  ...ShapeAnglesSchema.shape,
  close: ShapeArcCloseSchema,
  label: PathLabelSchema.optional(),
}).refine(hasRequiredShapeAngles, { path: ['startAngle'], message: 'Supply exactly two angle fields.' });

/** 持久化的 Arc 形状 */
export type IRArc = ShapeSource<ZodInput<typeof ArcSchema>> & RequiredShapeAngles;
