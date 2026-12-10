import {
  PathSchema,
  DrawableInstanceSchema,
  PathGeometrySchema,
  PathTransformSchema,
  PathDecorationSchema,
  PositionSchema,
} from '@retikz/core';
import type { IRTarget } from '@retikz/core';
import { NonNegativeNumberSchema, PositiveNumberSchema, NormalizedFractionSchema } from '@retikz/foundation';
import { enum as zodEnum, number, strictObject, union } from 'zod';
import type { RefinementCtx, input as ZodInput } from 'zod';

/** 形状复用的完整 Path 实例与呈现字段 */
export const ShapePathSchema = strictObject({
  ...DrawableInstanceSchema.shape,
  ...PathTransformSchema.shape,
  cornerRadius: PathGeometrySchema.shape.cornerRadius,
  ...PathDecorationSchema.shape,
  style: PathSchema.shape.style,
});

/** 盒拟合策略及其默认值 */
export const ShapeFitSchema = zodEnum(['contain', 'cover'])
  .default('contain')
  .describe('Fit inside or cover the authored bounding box.');

/** 局部圆弧闭合策略 */
export const ShapeClosedSchema = zodEnum(['open', 'chord', 'sector'])
  .default('chord')
  .describe('Closure of a partial outline: open, chord, or sector.');

/** 开放弧闭合策略 */
export const ShapeArcCloseSchema = zodEnum(['open', 'chord', 'sector'])
  .default('open')
  .describe('Arc closure: open, chord, or sector.');

/** 星形内半径比例 */
export const ShapeInnerRatioSchema = NormalizedFractionSchema.default(0.5).describe(
  'Ratio of inner to outer star radius.',
);

/** 首顶点的默认方向 */
export const ShapeVertexAngleSchema = number().default(-90).describe('Angle of the first outer vertex in degrees.');

/** 形状拟合的轴对齐盒 */
export const ShapeBoxSchema = union([
  strictObject({ x: number(), y: number(), width: PositiveNumberSchema, height: PositiveNumberSchema }),
  strictObject({ origin: PositionSchema, width: PositiveNumberSchema, height: PositiveNumberSchema }),
]).describe('Axis-aligned bounding box used to fit the shape.');

/** 角度字段，不在无角度完整轮廓上物化默认值 */
export const ShapeAnglesSchema = strictObject({
  startAngle: number().optional().describe('Start angle in degrees.'),
  endAngle: number().optional().describe('End angle in degrees.'),
  sweepAngle: number().optional().describe('Signed sweep in degrees; supply exactly two angle fields.'),
});

/** 盒调整字段 */
export const ShapeBoxAdjustmentSchema = strictObject({
  inset: NonNegativeNumberSchema.optional().describe('Uniform inward box adjustment.'),
  outset: NonNegativeNumberSchema.optional().describe('Uniform outward box adjustment.'),
});

/** 收窄必须由两个角度定义的有向圆弧 */
export const hasRequiredShapeAngles = <TShape extends ShapeAngles>(
  shape: TShape,
): shape is TShape & RequiredShapeAngles =>
  [shape.startAngle, shape.endAngle, shape.sweepAngle].filter(angle => angle !== undefined).length === 2;

/** 校验角度组合，完整轮廓允许不提供角度 */
export const refineShapeAngles = (
  input: ZodInput<typeof ShapeAnglesSchema> & { closed?: string },
  ctx: RefinementCtx,
): void => {
  const count = [input.startAngle, input.endAngle, input.sweepAngle].filter(value => value !== undefined).length;
  if (count !== 2 && count !== 0)
    ctx.addIssue({ code: 'custom', path: ['startAngle'], message: 'Supply exactly two angle fields.' });
  if (count === 0 && input.closed !== undefined)
    ctx.addIssue({ code: 'custom', path: ['closed'], message: 'Partial closure requires angles.' });
};

/** 校验盒调整与调整后的非退化边界 */
export const refineShapeBox = (
  input: ZodInput<typeof ShapeBoxAdjustmentSchema> & {
    box?: ZodInput<typeof ShapeBoxSchema>;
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

/** 形状轴向半径，保留显式零值 */
export const ShapeRadiusAxesSchema = strictObject({ x: NonNegativeNumberSchema, y: NonNegativeNumberSchema });

/** 圆形或椭圆形半径 */
export const ShapeRadiusSchema = union([NonNegativeNumberSchema, ShapeRadiusAxesSchema]);

/** 形状的 Core Path 公共属性 */
export type ShapePathProperties = ZodInput<typeof ShapePathSchema>;

/**
 * 创建 Source 时省略固定判别字段，保持几何 union 分支
 * @template TShape 去除命名空间与类型判别字段的原始图形类型
 */
export type ShapeProperties<TShape> = TShape extends object ? Omit<TShape, 'namespace' | 'type'> : never;

/**
 * 用公开 Target 契约收窄 schema preprocess 的宽输入
 * @template TShape 将目标字段收窄为 IRTarget 的原始图形类型
 */
export type ShapeSource<TShape> = TShape extends object
  ? {
      [TKey in keyof TShape]: TKey extends 'center' | 'corner1' | 'corner2'
        ? unknown extends TShape[TKey]
          ? IRTarget
          : TShape[TKey]
        : TShape[TKey];
    }
  : never;

/** 角度的紧凑 Source 描述 */
export type ShapeAngles = ZodInput<typeof ShapeAnglesSchema>;

/** Arc 与 Sector 恰好指定起始角、终止角、扫角中的两项 */
export type RequiredShapeAngles =
  | { startAngle: number; endAngle: number; sweepAngle?: never }
  | { startAngle: number; endAngle?: never; sweepAngle: number }
  | { startAngle?: never; endAngle: number; sweepAngle: number };

/** 轴对齐盒 Source */
export type ShapeBox = ZodInput<typeof ShapeBoxSchema>;
