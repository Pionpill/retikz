import { PositionSchema } from '@retikz/core';
import { NonNegativeNumberSchema, NormalizedFractionSchema } from '@retikz/foundation';
import { literal, strictObject, union, number } from 'zod';
import type { input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';
import { ShapePathSchema, ShapeVertexAngleSchema } from '../_shared';

/** 星形内半径比例 */
export const StarInnerRatioSchema = NormalizedFractionSchema.default(0.5).describe(
  'Ratio of inner to outer star radius.',
);

const properties = {
  ...ShapePathSchema.shape,
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  type: literal('star').describe('Composite type for the star shape.'),
  center: PositionSchema.describe('Star center coordinates.'),
  points: number().int().min(2).describe('Number of outer star vertices; at least two.'),
  outerRadius: NonNegativeNumberSchema.describe('Circumradius of outer star vertices.'),
  rotate: ShapeVertexAngleSchema,
};

/** Star 的持久化几何契约 */
export const StarSchema = union([
  strictObject({
    ...properties,
    innerRadius: NonNegativeNumberSchema.describe('Inner radius; cannot exceed the outer radius.'),
  }).superRefine((input, ctx) => {
    if (input.innerRadius > input.outerRadius)
      ctx.addIssue({ code: 'custom', path: ['innerRadius'], message: 'Inner radius cannot exceed outer radius.' });
  }),
  strictObject({ ...properties, innerRatio: StarInnerRatioSchema }),
]).describe('Semantic star polygon; lowered to a Core Stroke Path.');

/** 持久化的 Star 形状 */
export type IRStar = ZodInput<typeof StarSchema>;
