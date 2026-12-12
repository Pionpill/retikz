import { PositionSchema, TargetSchema, PathLabelSchema } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { literal, strictObject, union } from 'zod';
import type { input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';
import { ShapePathSchema, ShapeAnglesSchema, hasRequiredShapeAngles, ShapeRadiusAxesSchema } from '../_shared';
import type { RequiredShapeAngles } from '../_shared';

const properties = {
  ...ShapePathSchema.shape,
  /** 所属标准图形命名空间，固定为 `'standard'` */
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  /** 复合图形类型标记，固定为 `'sector'` */
  type: literal('sector').describe('Composite type for the sector shape.'),
  ...ShapeAnglesSchema.shape,
  /** 附着在外弧或扇形步骤上的可选标注配置 */
  label: PathLabelSchema.optional(),
};

/**
 * 实心扇形与环形扇区的持久化 IR Schema
 * @description 支持圆形（数值半径）与椭圆（`{ x, y }` 双半轴）两种轮廓，以及实心与环形两类形态：省略 `innerRadius` 或取零值时为实心扇形，`center` 可为坐标点或命名锚点引用；提供正的 `innerRadius` 时为环形扇区，`center` 必须为字面笛卡尔坐标，且内半径不得大于对应外半径（椭圆内半轴须同为零或同为正）。必须在 `startAngle`、`endAngle` 与 `sweepAngle` 中恰好提供两项以确定扫描区间（屏幕坐标系下 `0` 度指向 `+x`，正向沿顺时针递增）
 */
export const SectorSchema = union([
  strictObject({
    ...properties,
    /** 实心圆扇形的中心目标，支持坐标点或命名锚点引用 */
    center: TargetSchema.describe('Sector center target.'),
    /** 圆形扇区外半径（用户单位），非负数 */
    radius: NonNegativeNumberSchema.describe('Circular sector radius in user units.'),
    /** 实心圆扇形分支的可选零内半径 */
    innerRadius: literal(0).optional().describe('Zero inner radius for the filled-sector branch.'),
  }),
  strictObject({
    ...properties,
    /** 实心椭圆扇形的中心目标，支持坐标点或命名锚点引用 */
    center: TargetSchema.describe('Sector center target.'),
    /** 椭圆扇区水平与垂直外半轴（用户单位） */
    radius: ShapeRadiusAxesSchema.describe('Elliptical sector horizontal and vertical radii in user units.'),
    /** 实心椭圆扇形分支的可选零内半轴 `{ x: 0, y: 0 }` */
    innerRadius: strictObject({ x: literal(0), y: literal(0) })
      .optional()
      .describe('Zero inner radii for the filled elliptical-sector branch.'),
  }),
  strictObject({
    ...properties,
    /** 环形圆扇区的字面笛卡尔中心坐标，用于计算内外弧端点 */
    center: PositionSchema.describe('Sector center coordinates; literal Cartesian required for annular sectors.'),
    /** 圆形扇区外半径（用户单位），非负数 */
    radius: NonNegativeNumberSchema.describe('Circular sector radius in user units.'),
    /** 圆形扇区内半径（用户单位），非负数且不得超过外半径 `radius` */
    innerRadius: NonNegativeNumberSchema.optional().describe('Inner radius; cannot exceed the outer radius.'),
  }).superRefine((input, ctx) => {
    if (input.innerRadius !== undefined && input.innerRadius > input.radius)
      ctx.addIssue({ code: 'custom', path: ['innerRadius'], message: 'Inner radius cannot exceed outer radius.' });
  }),
  strictObject({
    ...properties,
    /** 环形椭圆扇区的字面笛卡尔中心坐标，用于计算内外弧端点 */
    center: PositionSchema.describe('Sector center coordinates; literal Cartesian required for annular sectors.'),
    /** 椭圆扇区水平与垂直外半轴（用户单位） */
    radius: ShapeRadiusAxesSchema.describe('Elliptical sector horizontal and vertical radii in user units.'),
    /** 椭圆扇区内半轴（用户单位），两轴须同为零或同为正且分别不超过对应外半轴 */
    innerRadius: ShapeRadiusAxesSchema.optional().describe('Inner radius; cannot exceed the outer radius.'),
  }).superRefine((input, ctx) => {
    if (input.innerRadius === undefined) return;
    if ((input.innerRadius.x === 0) !== (input.innerRadius.y === 0))
      ctx.addIssue({
        code: 'custom',
        path: ['innerRadius'],
        message: 'Inner axes must both be zero or both positive.',
      });

    if (input.innerRadius.x > input.radius.x || input.innerRadius.y > input.radius.y)
      ctx.addIssue({ code: 'custom', path: ['innerRadius'], message: 'Inner radii cannot exceed outer radii.' });
  }),
])
  .refine(hasRequiredShapeAngles, { path: ['startAngle'], message: 'Supply exactly two angle fields.' })
  .describe('Semantic filled or annular sector; lowered to a Core Stroke Path.');

/** 实心扇形或环形扇区的持久化 IR 类型，要求在起始角、终止角与扫角中恰好指定两项 */
export type IRSector = ZodInput<typeof SectorSchema> & RequiredShapeAngles;
