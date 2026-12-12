import { PositionSchema } from '@retikz/core';
import { NonNegativeNumberSchema, NormalizedFractionSchema } from '@retikz/foundation';
import { literal, strictObject, union, number } from 'zod';
import type { input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';
import { ShapePathSchema, ShapeVertexAngleSchema } from '../_shared';

/**
 * 星形内半径与外半径的比值 Schema
 * @description 取值位于 `[0, 1]` 区间，用于按外接圆半径比例推导星形凹陷内顶点的半径
 * @default 0.5
 */
export const StarInnerRatioSchema = NormalizedFractionSchema.default(0.5).describe(
  'Ratio of inner to outer star radius.',
);

const properties = {
  ...ShapePathSchema.shape,
  /** 所属标准图形命名空间，固定为 `'standard'` */
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  /** 复合图形类型标记，固定为 `'star'` */
  type: literal('star').describe('Composite type for the star shape.'),
  /** 星形中心的笛卡尔坐标 */
  center: PositionSchema.describe('Star center coordinates.'),
  /** 星形外角顶点数，必须为不小于 `2` 的整数 */
  points: number().int().min(2).describe('Number of outer star vertices; at least two.'),
  /** 星形外顶点的外接圆半径（用户单位），非负数 */
  outerRadius: NonNegativeNumberSchema.describe('Circumradius of outer star vertices.'),
  /**
   * 首个外顶点的方向角（单位为度），屏幕坐标系下 `0` 度指向 `+x`，`-90` 度朝向正上方
   * @default -90
   */
  rotate: ShapeVertexAngleSchema,
};

/**
 * 星形多边形的持久化 IR Schema
 * @description 由中心坐标、外角顶点数 `points`（至少为 `2`）、外半径 `outerRadius` 及首外顶点方向角 `rotate`（默认 `-90` 度）构成轮廓，并支持通过绝对内半径 `innerRadius`（不得大于 `outerRadius`）或内外半径比值 `innerRatio`（默认 `0.5`）两种互斥方式确定凹陷内顶点；两者均省略时按 `innerRatio` 默认值 `0.5` 计算
 */
export const StarSchema = union([
  strictObject({
    ...properties,
    /** 星形内顶点半径（用户单位），非负数且不得超过 `outerRadius` */
    innerRadius: NonNegativeNumberSchema.describe('Inner radius; cannot exceed the outer radius.'),
  }).superRefine((input, ctx) => {
    if (input.innerRadius > input.outerRadius)
      ctx.addIssue({ code: 'custom', path: ['innerRadius'], message: 'Inner radius cannot exceed outer radius.' });
  }),
  strictObject({
    ...properties,
    /**
     * 星形内半径与外半径的比值，取值范围 `[0, 1]`
     * @default 0.5
     */
    innerRatio: StarInnerRatioSchema,
  }),
]).describe('Semantic star polygon; lowered to a Core Stroke Path.');

/** 星形多边形的持久化 IR 类型，支持按绝对内半径或内外半径比例描述内顶点位置 */
export type IRStar = ZodInput<typeof StarSchema>;
