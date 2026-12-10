import { PositionSchema } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { literal, strictObject, union, number } from 'zod';
import type { input as ZodInput } from 'zod';

import { ShapePathSchema, ShapeVertexAngleSchema } from '../shared';
import type { ShapeSource } from '../shared';

const properties = {
  ...ShapePathSchema.shape,
  namespace: literal('standard').describe('Composite namespace for Standard drawing capabilities.'),
  type: literal('polygon').describe('Composite type for the polygon shape.'),
  center: PositionSchema.describe('Shape center; coordinate forms depend on the chosen geometry branch.'),
  sides: number().int().min(3).describe('Number of polygon sides; at least three.'),
  rotate: ShapeVertexAngleSchema,
};

/** Polygon 的持久化几何契约 */
export const PolygonSchema = union([
  strictObject({
    ...properties,
    radius: NonNegativeNumberSchema.describe('Radius in user units; an object specifies the two ellipse axes.'),
  }),
  strictObject({ ...properties, sideLength: NonNegativeNumberSchema.describe('Regular polygon side length.') }),
]);

/** 持久化的 Polygon 形状 */
export type IRPolygon = ShapeSource<ZodInput<typeof PolygonSchema>>;
