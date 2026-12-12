import {
  DrawableInstanceSchema,
  GraphicColorSchema,
  GraphicFillSchema,
  GraphicOpacitySchema,
  PathFillSchema,
  PathStrokeSchema,
} from '@retikz/core';
import { strictObject } from 'zod';
import type { infer as ZodInfer } from 'zod';

/**
 * 校验开放路径的描边外观样式
 * @description 组合核心图形颜色、透明度、路径描边与 `zIndex` 层级字段，供坐标轴、刻度与网格线等开放线段复用
 */
export const StandardPathStrokeStyleSchema = strictObject({
  ...GraphicColorSchema.shape,
  ...GraphicOpacitySchema.shape,
  ...PathStrokeSchema.shape,
  zIndex: DrawableInstanceSchema.shape.zIndex,
}).describe('Standard presentation stroke style composed from Core graphic and path fragments.');

/**
 * 校验闭合边框路径的描边与填充外观样式
 * @description 在 `StandardPathStrokeStyleSchema` 基础上扩展核心填充字段，供画框与网格外框等闭合矩形路径复用
 */
export const StandardPathBorderStyleSchema = strictObject({
  ...StandardPathStrokeStyleSchema.shape,
  ...GraphicFillSchema.shape,
  ...PathFillSchema.shape,
}).describe('Standard presentation border style composed from Core graphic, stroke, and fill fragments.');

/** 开放路径描边样式的持久化输入类型 */
export type IRStandardPathStrokeStyle = ZodInfer<typeof StandardPathStrokeStyleSchema>;

/** 闭合边框路径描边与填充样式的持久化输入类型 */
export type IRStandardPathBorderStyle = ZodInfer<typeof StandardPathBorderStyleSchema>;
