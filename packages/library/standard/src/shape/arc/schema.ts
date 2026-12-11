import { TargetSchema, PathLabelSchema } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { enum as zodEnum, literal, strictObject, union } from 'zod';
import type { input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';
import { ShapePathSchema, ShapeAnglesSchema, hasRequiredShapeAngles, ShapeRadiusAxesSchema } from '../_shared';
import type { RequiredShapeAngles } from '../_shared';

const arcRadiusSchema = union([NonNegativeNumberSchema, ShapeRadiusAxesSchema]);

const arcCloseSchema = zodEnum(['open', 'chord', 'sector'])
  .default('open')
  .describe('Arc closure: open, chord, or sector.');

/**
 * 圆弧与椭圆弧的持久化 IR Schema
 * @description 支持传入单一非负数值表示圆弧半径，或 `{ x, y }` 表示椭圆弧的水平与垂直半轴。必须在 `startAngle`、`endAngle` 与 `sweepAngle` 中恰好提供两项以确定起止角与扫描方向（屏幕坐标系下 `0` 度指向 `+x`，正向沿顺时针递增）；通过 `close` 控制保持开放、弦闭合或扇形闭合
 */
export const ArcSchema = strictObject({
  ...ShapePathSchema.shape,
  /** 所属标准图形命名空间，固定为 `'standard'` */
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  /** 复合图形类型标记，固定为 `'arc'` */
  type: literal('arc').describe('Composite type for the arc shape.'),
  /** 圆弧或椭圆弧的中心目标，支持坐标点或命名锚点引用 */
  center: TargetSchema.describe('Arc center target.'),
  /** 半径长度（用户单位）；传入 `{ x, y }` 时表示椭圆弧的水平与垂直半轴 */
  radius: arcRadiusSchema.describe('Radius in user units; an object specifies the two ellipse axes.'),
  ...ShapeAnglesSchema.shape,
  /**
   * 弧段闭合策略，可选开放弧（`'open'`）、弦闭合（`'chord'`）或扇形闭合（`'sector'`）
   * @default 'open'
   */
  close: arcCloseSchema,
  /** 附着在弧段步骤上的可选标注配置 */
  label: PathLabelSchema.optional(),
})
  .refine(hasRequiredShapeAngles, { path: ['startAngle'], message: 'Supply exactly two angle fields.' })
  .describe('Semantic circular or elliptical arc; lowered to a Core Stroke Path.');

/** 圆弧或椭圆弧的持久化 IR 类型，要求在起始角、终止角与扫角中恰好指定两项 */
export type IRArc = ZodInput<typeof ArcSchema> & RequiredShapeAngles;
