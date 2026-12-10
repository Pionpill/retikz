import { PositionSchema, TargetSchema } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { enum as zodEnum, literal, strictObject, union } from 'zod';
import type { input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';
import {
  ShapeAnglesSchema,
  ShapeBoxAdjustmentSchema,
  ShapeBoxSchema,
  ShapeClosedSchema,
  ShapePathSchema,
  refineShapeAngles,
  refineShapeBox,
} from '../_shared';

/** 盒拟合策略及其默认值 */
export const CircleFitSchema = zodEnum(['contain', 'cover'])
  .default('contain')
  .describe('Fit inside or cover the authored bounding box.');

const properties = {
  ...ShapePathSchema.shape,
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  type: literal('circle').describe('Composite type for the circle shape.'),
  ...ShapeAnglesSchema.shape,
  closed: ShapeClosedSchema.unwrap().optional().describe('Closure of a partial outline: open, chord, or sector.'),
};

const fitProperties = { ...ShapeBoxAdjustmentSchema.shape, fit: CircleFitSchema };

/** 持久化圆形 composite 的互斥几何输入 */
export const CircleSchema = union([
  strictObject({
    ...properties,
    center: TargetSchema.describe('Circle center target.'),
    radius: NonNegativeNumberSchema.describe('Circle radius in user units.'),
  }),
  strictObject({
    ...properties,
    center: TargetSchema.describe('Circle center target.'),
    diameter: NonNegativeNumberSchema.describe('Circle diameter in user units.'),
  }),
  strictObject({
    ...properties,
    from: PositionSchema.describe('First endpoint of the circle diameter.'),
    to: PositionSchema.describe('Second endpoint of the circle diameter.'),
  }),
  strictObject({
    ...properties,
    ...fitProperties,
    corner1: PositionSchema.describe('First corner of the authored bounding rectangle.'),
    corner2: PositionSchema.describe('Opposite corner of the authored bounding rectangle.'),
  }).superRefine(refineShapeBox),
  strictObject({ ...properties, ...fitProperties, box: ShapeBoxSchema }).superRefine(refineShapeBox),
])
  .superRefine(refineShapeAngles)
  .describe('Semantic circle with one geometry description; lowered to a Core Stroke Path.');

/** 持久化的 Circle 形状 */
export type IRCircle = ZodInput<typeof CircleSchema>;
