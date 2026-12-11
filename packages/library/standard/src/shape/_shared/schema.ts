import {
  PathSchema,
  DrawableInstanceSchema,
  PathGeometrySchema,
  PathTransformSchema,
  PathDecorationSchema,
} from '@retikz/core';
import { NonNegativeNumberSchema, PositiveNumberSchema } from '@retikz/foundation';
import { enum as zodEnum, number, strictObject } from 'zod';
import type { RefinementCtx, input as ZodInput } from 'zod';

/** 形状复用的完整 Path 实例与呈现字段 */
export const ShapePathSchema = strictObject({
  ...DrawableInstanceSchema.shape,
  ...PathTransformSchema.shape,
  cornerRadius: PathGeometrySchema.shape.cornerRadius,
  ...PathDecorationSchema.shape,
  style: PathSchema.shape.style,
});

/** 局部圆弧闭合策略 */
export const ShapeClosedSchema = zodEnum(['open', 'chord', 'sector'])
  .default('chord')
  .describe('Closure of a partial outline: open, chord, or sector.');

/** 首顶点的默认方向 */
export const ShapeVertexAngleSchema = number().default(-90).describe('Angle of the first outer vertex in degrees.');

/** 形状拟合的轴对齐盒 */
export const ShapeBoxSchema = strictObject({
  x: number(),
  y: number(),
  width: PositiveNumberSchema,
  height: PositiveNumberSchema,
}).describe('Axis-aligned bounding box used to fit the shape.');

/** 盒调整字段 */
export const ShapeBoxAdjustmentSchema = strictObject({
  inset: NonNegativeNumberSchema.optional().describe('Uniform inward box adjustment.'),
  outset: NonNegativeNumberSchema.optional().describe('Uniform outward box adjustment.'),
});

/** 角度字段，不在无角度完整轮廓上物化默认值 */
export const ShapeAnglesSchema = strictObject({
  startAngle: number().optional().describe('Start angle in degrees.'),
  endAngle: number().optional().describe('End angle in degrees.'),
  sweepAngle: number().optional().describe('Signed sweep in degrees; supply exactly two angle fields.'),
});

/** 形状轴向半径，保留显式零值 */
export const ShapeRadiusAxesSchema = strictObject({ x: NonNegativeNumberSchema, y: NonNegativeNumberSchema });

/** Shape 下沉为 Core Path 时需要透传的字段键列表 */
export const SHAPE_PATH_KEYS = ShapePathSchema.keyof().options;

/** Shape 局部圆弧的默认闭合策略 */
export const DEFAULT_SHAPE_CLOSED = ShapeClosedSchema.parse(undefined);

/** Shape 首顶点的默认方向角（度） */
export const DEFAULT_SHAPE_VERTEX_ANGLE = ShapeVertexAngleSchema.parse(undefined);

/** 形状的 Core Path 公共属性 */
export type ShapePathProperties = ZodInput<typeof ShapePathSchema>;

/** 轴对齐盒 Source */
export type ShapeBox = ZodInput<typeof ShapeBoxSchema>;

/** 角度的紧凑 Source 描述 */
export type ShapeAngles = ZodInput<typeof ShapeAnglesSchema>;

/** Arc 与 Sector 恰好指定起始角、终止角、扫角中的两项 */
export type RequiredShapeAngles =
  | { startAngle: number; endAngle: number; sweepAngle?: never }
  | { startAngle: number; endAngle?: never; sweepAngle: number }
  | { startAngle?: never; endAngle: number; sweepAngle: number };

/**
 * 创建 Source 时省略固定判别字段，保持几何 union 分支
 * @template TShape 去除命名空间与类型判别字段的原始图形类型
 */
export type ShapeProperties<TShape> = TShape extends object ? Omit<TShape, 'namespace' | 'type'> : never;

/** 收窄必须由两个角度定义的有向圆弧 */
export const hasRequiredShapeAngles = <TShape extends ShapeAngles>(
  shape: TShape,
): shape is TShape & RequiredShapeAngles =>
  [shape.startAngle, shape.endAngle, shape.sweepAngle].filter(angle => angle !== undefined).length === 2;

/** 校验角度组合，完整轮廓允许不提供角度 */
export const refineShapeAngles = (input: ShapeAngles & { closed?: string }, ctx: RefinementCtx): void => {
  const count = [input.startAngle, input.endAngle, input.sweepAngle].filter(value => value !== undefined).length;
  if (count !== 2 && count !== 0)
    ctx.addIssue({ code: 'custom', path: ['startAngle'], message: 'Supply exactly two angle fields.' });
  if (count === 0 && input.closed !== undefined)
    ctx.addIssue({ code: 'custom', path: ['closed'], message: 'Partial closure requires angles.' });
};

/** 校验盒调整与调整后的非退化边界 */
export const refineShapeBox = (
  input: ZodInput<typeof ShapeBoxAdjustmentSchema> & {
    box?: ShapeBox;
    corner1?: [number, number];
    corner2?: [number, number];
  },
  ctx: RefinementCtx,
): void => {
  if (input.inset !== undefined && input.outset !== undefined)
    ctx.addIssue({ code: 'custom', path: ['inset'], message: 'Use inset or outset, not both.' });
  const width = input.box?.width ?? Math.abs((input.corner2?.[0] ?? 0) - (input.corner1?.[0] ?? 0));
  const height = input.box?.height ?? Math.abs((input.corner2?.[1] ?? 0) - (input.corner1?.[1] ?? 0));
  const delta = input.outset ?? -(input.inset ?? 0);
  if (width + 2 * delta <= 0 || height + 2 * delta <= 0)
    ctx.addIssue({ code: 'custom', path: ['inset'], message: 'Adjusted box must have positive dimensions.' });
};
