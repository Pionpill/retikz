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

/**
 * 圆形按边界盒拟合时的适配策略 Schema
 * @description `'contain'` 取边界盒较短边作为直径使圆内切于盒内，`'cover'` 取较长边作为直径使圆的外接正方形覆盖边界盒
 * @default 'contain'
 */
export const CircleFitSchema = zodEnum(['contain', 'cover'])
  .default('contain')
  .describe('Fit inside or cover the authored bounding box.');

const properties = {
  ...ShapePathSchema.shape,
  /** 所属标准图形命名空间，固定为 `'standard'` */
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  /** 复合图形类型标记，固定为 `'circle'` */
  type: literal('circle').describe('Composite type for the circle shape.'),
  ...ShapeAnglesSchema.shape,
  /** 局部圆弧的闭合策略；仅在提供角度字段时允许指定，提供角度但省略本字段时按 `'chord'` 闭合 */
  closed: ShapeClosedSchema.unwrap().optional().describe('Closure of a partial outline: open, chord, or sector.'),
};

const fitProperties = {
  ...ShapeBoxAdjustmentSchema.shape,
  /**
   * 边界盒拟合策略，`'contain'` 按较短边内切，`'cover'` 按较长边覆盖
   * @default 'contain'
   */
  fit: CircleFitSchema,
};

/**
 * 圆形的持久化 IR Schema
 * @description 支持五种互斥几何描述：圆心与半径、圆心与直径、直径两端点 `from` 与 `to`、对角点 `corner1` 与 `corner2`（可配 `inset`/`outset` 与 `fit`）以及边界盒 `box`（可配 `inset`/`outset` 与 `fit`）。省略所有角度字段时绘制完整圆形；在 `startAngle`、`endAngle` 与 `sweepAngle` 中恰好提供两项时绘制局部圆弧（屏幕坐标系下 `0` 度指向 `+x`，正向沿顺时针递增）
 */
export const CircleSchema = union([
  strictObject({
    ...properties,
    /** 圆心目标，支持坐标点或命名锚点引用 */
    center: TargetSchema.describe('Circle center target.'),
    /** 圆半径（用户单位），非负数 */
    radius: NonNegativeNumberSchema.describe('Circle radius in user units.'),
  }),
  strictObject({
    ...properties,
    /** 圆心目标，支持坐标点或命名锚点引用 */
    center: TargetSchema.describe('Circle center target.'),
    /** 圆直径（用户单位），非负数 */
    diameter: NonNegativeNumberSchema.describe('Circle diameter in user units.'),
  }),
  strictObject({
    ...properties,
    /** 直径的第一个端点坐标 */
    from: PositionSchema.describe('First endpoint of the circle diameter.'),
    /** 直径的第二个端点坐标 */
    to: PositionSchema.describe('Second endpoint of the circle diameter.'),
  }),
  strictObject({
    ...properties,
    ...fitProperties,
    /** 边界矩形的第一个角点坐标 */
    corner1: PositionSchema.describe('First corner of the authored bounding rectangle.'),
    /** 边界矩形的对角点坐标 */
    corner2: PositionSchema.describe('Opposite corner of the authored bounding rectangle.'),
  }).superRefine(refineShapeBox),
  strictObject({
    ...properties,
    ...fitProperties,
    /** 用于拟合圆形的轴对齐边界盒 */
    box: ShapeBoxSchema,
  }).superRefine(refineShapeBox),
])
  .superRefine(refineShapeAngles)
  .describe('Semantic circle with one geometry description; lowered to a Core Stroke Path.');

/** 圆形的持久化 IR 类型，涵盖圆心半径、圆心直径、直径端点、对角点与边界盒五种互斥几何分支 */
export type IRCircle = ZodInput<typeof CircleSchema>;
