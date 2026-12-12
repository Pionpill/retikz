import { PositionSchema, TargetSchema } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { literal, strictObject, union } from 'zod';
import type { input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';
import { ShapePathSchema } from '../_shared';

const properties = {
  ...ShapePathSchema.shape,
  /** 所属标准图形命名空间，固定为 `'standard'` */
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  /** 复合图形类型标记，固定为 `'rectangle'` */
  type: literal('rectangle').describe('Composite type for the rectangle shape.'),
  /**
   * 矩形四个角的圆角半径（用户单位），非负数；渲染时会被限制为不超过短边的一半
   * @default 0
   */
  cornerRadius: NonNegativeNumberSchema.default(0).describe(
    'Corner radius; clamped to half the shorter rectangle side.',
  ),
};

/**
 * 矩形与正方形的持久化 IR Schema
 * @description 支持四种互斥几何描述：对角目标 `corner1` 与 `corner2`、中心与宽高 `width`/`height`、中心与正方形边长 `side` 以及起点角 `corner1` 配合宽高 `width`/`height`；通过 `cornerRadius`（默认 `0`）控制圆角半径
 */
export const RectangleSchema = union([
  strictObject({
    ...properties,
    /** 矩形的第一个角目标，支持坐标点或命名锚点引用 */
    corner1: TargetSchema.describe('First corner of the authored bounding rectangle.'),
    /** 矩形的对角目标，支持坐标点或命名锚点引用 */
    corner2: TargetSchema.describe('Opposite corner of the authored bounding rectangle.'),
  }),
  strictObject({
    ...properties,
    /** 矩形中心的笛卡尔坐标 */
    center: PositionSchema.describe('Rectangle center coordinates.'),
    /** 矩形宽度（用户单位），非负数 */
    width: NonNegativeNumberSchema.describe('Rectangle width in user units.'),
    /** 矩形高度（用户单位），非负数 */
    height: NonNegativeNumberSchema.describe('Rectangle height in user units.'),
  }),
  strictObject({
    ...properties,
    /** 正方形中心的笛卡尔坐标 */
    center: PositionSchema.describe('Rectangle center coordinates.'),
    /** 正方形边长（用户单位），非负数 */
    side: NonNegativeNumberSchema.describe('Square side length.'),
  }),
  strictObject({
    ...properties,
    /** 矩形起始角点的笛卡尔坐标，对角点按 `[corner1[0] + width, corner1[1] + height]` 推导 */
    corner1: PositionSchema.describe('First corner of the authored bounding rectangle.'),
    /** 矩形宽度（用户单位），非负数 */
    width: NonNegativeNumberSchema.describe('Rectangle width in user units.'),
    /** 矩形高度（用户单位），非负数 */
    height: NonNegativeNumberSchema.describe('Rectangle height in user units.'),
  }),
]).describe('Semantic rectangle with one geometry description; lowered to a Core Stroke Path.');

/** 矩形与正方形的持久化 IR 类型，涵盖对角点、中心宽高、中心边长与起点宽高四种互斥几何分支 */
export type IRRectangle = ZodInput<typeof RectangleSchema>;
