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

/**
 * 标准几何图形共用的路径字段 Schema
 * @description 聚合 Core Path 的实例标识、变换、圆角、装饰与样式字段，作为各几何图形持久化契约的公共基础
 */
export const ShapePathSchema = strictObject({
  ...DrawableInstanceSchema.shape,
  ...PathTransformSchema.shape,
  cornerRadius: PathGeometrySchema.shape.cornerRadius,
  ...PathDecorationSchema.shape,
  style: PathSchema.shape.style,
});

/**
 * 局部圆弧或椭圆弧轮廓的闭合策略 Schema
 * @description 支持保持开放（`'open'`）、用弦连接起终点（`'chord'`）以及连向中心形成扇形（`'sector'`）
 * @default 'chord'
 */
export const ShapeClosedSchema = zodEnum(['open', 'chord', 'sector'])
  .default('chord')
  .describe('Closure of a partial outline: open, chord, or sector.');

/**
 * 多边形与星形首个外顶点的方向角 Schema（单位为度）
 * @description 在屏幕坐标系下，`0` 度指向正右（`+x`），`90` 度指向正下（`+y`），`-90` 度朝向正上方
 * @default -90
 */
export const ShapeVertexAngleSchema = number().default(-90).describe('Angle of the first outer vertex in degrees.');

/**
 * 用于拟合圆形或椭圆的轴对齐边界盒 Schema
 * @description 由起点坐标 `(x, y)` 与正的宽高尺寸确定矩形范围
 */
export const ShapeBoxSchema = strictObject({
  /** 边界盒起点横坐标（屏幕坐标系下为左上角） */
  x: number(),
  /** 边界盒起点纵坐标（屏幕坐标系下为左上角） */
  y: number(),
  /** 边界盒宽度，必须大于 `0` */
  width: PositiveNumberSchema,
  /** 边界盒高度，必须大于 `0` */
  height: PositiveNumberSchema,
}).describe('Axis-aligned bounding box used to fit the shape.');

/**
 * 边界盒内缩与外扩调整字段 Schema
 * @description `inset` 与 `outset` 互斥，均在水平与垂直两个方向的两侧对称生效
 */
export const ShapeBoxAdjustmentSchema = strictObject({
  /** 向内均匀收缩边界盒的距离，非负数，与 `outset` 互斥 */
  inset: NonNegativeNumberSchema.optional().describe('Uniform inward box adjustment.'),
  /** 向外均匀扩张边界盒的距离，非负数，与 `inset` 互斥 */
  outset: NonNegativeNumberSchema.optional().describe('Uniform outward box adjustment.'),
});

/**
 * 几何图形角度字段 Schema（单位为度）
 * @description 三个角度字段均保持可选且不设默认值，供不同图形按需约束是必须提供两项还是允许全部省略以绘制完整轮廓。在屏幕坐标系下，`0` 度指向 `+x`，角度增大沿顺时针方向旋转
 */
export const ShapeAnglesSchema = strictObject({
  /** 起始角（度） */
  startAngle: number().optional().describe('Start angle in degrees.'),
  /** 终止角（度） */
  endAngle: number().optional().describe('End angle in degrees.'),
  /** 有符号扫角（度），正值沿屏幕顺时针扫描，负值沿逆时针扫描 */
  sweepAngle: number().optional().describe('Signed sweep in degrees; supply exactly two angle fields.'),
});

/**
 * 椭圆或椭圆弧双半轴长度 Schema
 * @description 水平与垂直半轴均为非负数，允许显式传入 `0` 以表达退化尺寸
 */
export const ShapeRadiusAxesSchema = strictObject({
  /** 水平方向半轴长度，允许为 `0` */
  x: NonNegativeNumberSchema,
  /** 垂直方向半轴长度，允许为 `0` */
  y: NonNegativeNumberSchema,
});

/** 标准几何图形下沉为 Core Path 时需要提取并透传的路径字段键列表 */
export const SHAPE_PATH_KEYS = ShapePathSchema.keyof().options;

/**
 * 局部圆弧或椭圆弧轮廓的默认闭合策略
 * @default 'chord'
 */
export const DEFAULT_SHAPE_CLOSED = ShapeClosedSchema.parse(undefined);

/**
 * 多边形与星形首个外顶点的默认方向角（度）
 * @default -90
 */
export const DEFAULT_SHAPE_VERTEX_ANGLE = ShapeVertexAngleSchema.parse(undefined);

/** 标准几何图形可透传到 Core Path 的公共属性集合 */
export type ShapePathProperties = ZodInput<typeof ShapePathSchema>;

/** 用于拟合圆形或椭圆的轴对齐边界盒输入类型 */
export type ShapeBox = ZodInput<typeof ShapeBoxSchema>;

/** 几何图形可选角度字段的输入类型，包含起始角、终止角与有符号扫角 */
export type ShapeAngles = ZodInput<typeof ShapeAnglesSchema>;

/**
 * 必须恰好指定两项的有向弧角度组合类型
 * @description 用于圆弧与扇形等有向弧图形，要求在 `startAngle`、`endAngle` 与 `sweepAngle` 中恰好提供两项以唯一确定起止角与扫描方向
 */
export type RequiredShapeAngles =
  | { startAngle: number; endAngle: number; sweepAngle?: never }
  | { startAngle: number; endAngle?: never; sweepAngle: number }
  | { startAngle?: never; endAngle: number; sweepAngle: number };

/**
 * 几何图形工厂函数使用的输入属性类型
 * @description 省略固定的 `namespace` 与 `type` 判别字段，并对联合类型做分发处理以保留各互斥几何分支
 * @template TShape 原始几何图形的 IR 类型
 */
export type ShapeProperties<TShape> = TShape extends object ? Omit<TShape, 'namespace' | 'type'> : never;

/**
 * 判断图形输入是否恰好提供了起始角、终止角与扫角中的两项
 * @template TShape 包含角度字段的图形输入类型
 * @param shape 待检查的图形输入
 * @returns 恰好提供两个角度字段时返回 `true`，并将输入收窄为包含 `RequiredShapeAngles`
 */
export const hasRequiredShapeAngles = <TShape extends ShapeAngles>(
  shape: TShape,
): shape is TShape & RequiredShapeAngles =>
  [shape.startAngle, shape.endAngle, shape.sweepAngle].filter(angle => angle !== undefined).length === 2;

/**
 * 校验支持完整轮廓图形的角度组合与局部闭合字段
 * @description 允许省略全部角度以绘制完整轮廓，或恰好提供两项角度以绘制局部轮廓；未提供角度时不允许指定 `closed`
 * @param input 包含角度字段与可选 `closed` 字段的待校验对象
 * @param ctx Zod 校验上下文，用于在规则不满足时记录问题
 */
export const refineShapeAngles = (input: ShapeAngles & { closed?: string }, ctx: RefinementCtx): void => {
  const count = [input.startAngle, input.endAngle, input.sweepAngle].filter(value => value !== undefined).length;
  if (count !== 2 && count !== 0)
    ctx.addIssue({ code: 'custom', path: ['startAngle'], message: 'Supply exactly two angle fields.' });
  if (count === 0 && input.closed !== undefined)
    ctx.addIssue({ code: 'custom', path: ['closed'], message: 'Partial closure requires angles.' });
};

/**
 * 校验边界盒的内缩外扩配置及调整后的有效尺寸
 * @description 禁止同时提供 `inset` 与 `outset`，并要求经调整后的盒宽与盒高均严格大于 `0`
 * @param input 包含边界盒或对角点以及可选 `inset`、`outset` 的待校验对象
 * @param ctx Zod 校验上下文，用于在规则不满足时记录问题
 */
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
