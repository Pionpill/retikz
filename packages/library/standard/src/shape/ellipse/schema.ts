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
  /** 所属标准图形命名空间，固定为 `'standard'` */
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  /** 复合图形类型标记，固定为 `'ellipse'` */
  type: literal('ellipse').describe('Composite type for the ellipse shape.'),
  ...ShapeAnglesSchema.shape,
  /** 局部椭圆弧的闭合策略；仅在提供角度字段时允许指定，提供角度但省略本字段时按 `'chord'` 闭合 */
  closed: ShapeClosedSchema.unwrap().optional().describe('Closure of a partial outline: open, chord, or sector.'),
};

/**
 * 椭圆的持久化 IR Schema
 * @description 支持四种互斥几何描述：中心与 `{ x, y }` 双半轴、中心与双轴直径 `diameterX` 与 `diameterY`、对角点 `corner1` 与 `corner2`（可配 `inset`/`outset`）以及边界盒 `box`（可配 `inset`/`outset`）。省略所有角度字段时绘制完整椭圆；在 `startAngle`、`endAngle` 与 `sweepAngle` 中恰好提供两项时绘制局部椭圆弧（屏幕坐标系下 `0` 度指向 `+x`，正向沿顺时针递增）
 */
export const EllipseSchema = union([
  strictObject({
    ...properties,
    /** 椭圆中心目标，支持坐标点或命名锚点引用 */
    center: TargetSchema.describe('Ellipse center target.'),
    /** 椭圆水平与垂直半轴长度（用户单位） */
    radius: ShapeRadiusAxesSchema.describe('Ellipse horizontal and vertical radii in user units.'),
  }),
  strictObject({
    ...properties,
    /** 椭圆中心目标，支持坐标点或命名锚点引用 */
    center: TargetSchema.describe('Ellipse center target.'),
    /** 椭圆水平直径（用户单位），非负数 */
    diameterX: NonNegativeNumberSchema.describe('Horizontal ellipse diameter.'),
    /** 椭圆垂直直径（用户单位），非负数 */
    diameterY: NonNegativeNumberSchema.describe('Vertical ellipse diameter.'),
  }),
  strictObject({
    ...properties,
    ...ShapeBoxAdjustmentSchema.shape,
    /** 边界矩形的第一个角点坐标 */
    corner1: PositionSchema.describe('First corner of the authored bounding rectangle.'),
    /** 边界矩形的对角点坐标 */
    corner2: PositionSchema.describe('Opposite corner of the authored bounding rectangle.'),
  }).superRefine(refineShapeBox),
  strictObject({
    ...properties,
    ...ShapeBoxAdjustmentSchema.shape,
    /** 用于拟合椭圆的轴对齐边界盒 */
    box: ShapeBoxSchema,
  }).superRefine(refineShapeBox),
])
  .superRefine(refineShapeAngles)
  .describe('Semantic ellipse with one geometry description; lowered to a Core Stroke Path.');

/** 椭圆的持久化 IR 类型，涵盖中心半轴、中心双轴直径、对角点与边界盒四种互斥几何分支 */
export type IREllipse = ZodInput<typeof EllipseSchema>;
