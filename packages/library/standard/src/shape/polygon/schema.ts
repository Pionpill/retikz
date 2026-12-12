import { PositionSchema } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { literal, strictObject, union, number } from 'zod';
import type { input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';
import { ShapePathSchema, ShapeVertexAngleSchema } from '../_shared';

const properties = {
  ...ShapePathSchema.shape,
  /** 所属标准图形命名空间，固定为 `'standard'` */
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  /** 复合图形类型标记，固定为 `'polygon'` */
  type: literal('polygon').describe('Composite type for the polygon shape.'),
  /** 正多边形中心的笛卡尔坐标 */
  center: PositionSchema.describe('Polygon center coordinates.'),
  /** 边数，必须为不小于 `3` 的整数 */
  sides: number().int().min(3).describe('Number of polygon sides; at least three.'),
  /**
   * 首个顶点的方向角（单位为度），屏幕坐标系下 `0` 度指向 `+x`，`-90` 度朝向正上方
   * @default -90
   */
  rotate: ShapeVertexAngleSchema,
};

/**
 * 正多边形的持久化 IR Schema
 * @description 由中心坐标、边数 `sides`（至少为 `3`）及首顶点方向角 `rotate`（默认 `-90` 度）定义朝向，并支持按外接圆半径 `radius` 或边长 `sideLength` 两种互斥方式指定尺寸
 */
export const PolygonSchema = union([
  strictObject({
    ...properties,
    /** 正多边形外接圆半径（用户单位），非负数 */
    radius: NonNegativeNumberSchema.describe('Circumradius of the regular polygon in user units.'),
  }),
  strictObject({
    ...properties,
    /** 正多边形单条边的长度（用户单位），非负数 */
    sideLength: NonNegativeNumberSchema.describe('Regular polygon side length.'),
  }),
]).describe('Semantic regular polygon; lowered to a Core Stroke Path.');

/** 正多边形的持久化 IR 类型，支持按外接圆半径或边长描述尺寸 */
export type IRPolygon = ZodInput<typeof PolygonSchema>;
