import { PositionSchema, TargetSchema } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { literal, strictObject, union } from 'zod';
import type { input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';
import {
  ShapePathSchema,
  ShapeAnglesSchema,
  ShapeClosedSchema,
  ShapeBoxAdjustmentSchema,
  ShapeBoxSchema,
  refineShapeBox,
  refineShapeAngles,
  ShapeRadiusAxesSchema,
} from '../_shared';

const properties = {
  ...ShapePathSchema.shape,
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  type: literal('ellipse').describe('Composite type for the ellipse shape.'),
  ...ShapeAnglesSchema.shape,
  closed: ShapeClosedSchema.unwrap().optional().describe('Closure of a partial outline: open, chord, or sector.'),
};

/** Ellipse 的持久化几何契约 */
export const EllipseSchema = union([
  strictObject({
    ...properties,
    center: TargetSchema.describe('Ellipse center target.'),
    radius: ShapeRadiusAxesSchema.describe('Ellipse horizontal and vertical radii in user units.'),
  }),
  strictObject({
    ...properties,
    center: TargetSchema.describe('Ellipse center target.'),
    diameterX: NonNegativeNumberSchema.describe('Horizontal ellipse diameter.'),
    diameterY: NonNegativeNumberSchema.describe('Vertical ellipse diameter.'),
  }),
  strictObject({
    ...properties,
    ...ShapeBoxAdjustmentSchema.shape,
    corner1: PositionSchema.describe('First corner of the authored bounding rectangle.'),
    corner2: PositionSchema.describe('Opposite corner of the authored bounding rectangle.'),
  }).superRefine(refineShapeBox),
  strictObject({ ...properties, ...ShapeBoxAdjustmentSchema.shape, box: ShapeBoxSchema }).superRefine(refineShapeBox),
])
  .superRefine(refineShapeAngles)
  .describe('Semantic ellipse with one geometry description; lowered to a Core Stroke Path.');

/** 持久化的 Ellipse 形状 */
export type IREllipse = ZodInput<typeof EllipseSchema>;
