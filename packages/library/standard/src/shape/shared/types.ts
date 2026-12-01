import type { IRTarget } from '@retikz/core';
import type { input as ZodInput } from 'zod';

import type { ShapeAnglesSchema, ShapeBoxSchema, ShapePathSchema } from './schema';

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
