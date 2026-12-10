import { PositionSchema } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { literal, strictObject, union, number } from 'zod';
import type { input as ZodInput } from 'zod';

import { ShapePathSchema, ShapeVertexAngleSchema, ShapeInnerRatioSchema } from '../shared';
import type { ShapeSource } from '../shared';

const properties = {
  ...ShapePathSchema.shape,
  namespace: literal('standard').describe('Composite namespace for Standard drawing capabilities.'),
  type: literal('star').describe('Composite type for the star shape.'),
  center: PositionSchema.describe('Shape center; coordinate forms depend on the chosen geometry branch.'),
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
  strictObject({ ...properties, innerRatio: ShapeInnerRatioSchema }),
]);

/** 持久化的 Star 形状 */
export type IRStar = ShapeSource<ZodInput<typeof StarSchema>>;
