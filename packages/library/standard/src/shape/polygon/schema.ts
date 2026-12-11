import { PositionSchema } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { literal, strictObject, union, number } from 'zod';
import type { input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';
import { ShapePathSchema, ShapeVertexAngleSchema } from '../_shared';

const properties = {
  ...ShapePathSchema.shape,
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  type: literal('polygon').describe('Composite type for the polygon shape.'),
  center: PositionSchema.describe('Polygon center coordinates.'),
  sides: number().int().min(3).describe('Number of polygon sides; at least three.'),
  rotate: ShapeVertexAngleSchema,
};

/** Polygon 的持久化几何契约 */
export const PolygonSchema = union([
  strictObject({
    ...properties,
    radius: NonNegativeNumberSchema.describe('Circumradius of the regular polygon in user units.'),
  }),
  strictObject({ ...properties, sideLength: NonNegativeNumberSchema.describe('Regular polygon side length.') }),
]).describe('Semantic regular polygon; lowered to a Core Stroke Path.');

/** 持久化的 Polygon 形状 */
export type IRPolygon = ZodInput<typeof PolygonSchema>;
