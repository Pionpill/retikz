import { BoundaryFit, Side } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import type { infer as ZodInfer } from 'zod';
import { array, number, strictObject, enum as zodEnum } from 'zod';

/** 允许作为多端口槽位承载边的方位枚举 */
const BoundaryPortSideSchema = zodEnum([Side.Top, Side.Right, Side.Bottom, Side.Left]);

/** 带统一留白参数的基础连接面 Schema */
const GapBoundaryParamsSchema = strictObject({
  gap: number().default(0).describe('Signed user-unit gap added to both half-axes of the boundary box.'),
});

/** Cardinal 四向端口连接面参数 Schema */
export const CardinalBoundaryParamsSchema = GapBoundaryParamsSchema.describe(
  'Cardinal four-way midpoint port boundary parameters.',
);

/** Cardinal 连接面参数 */
export type CardinalBoundaryParams = ZodInfer<typeof CardinalBoundaryParamsSchema>;

/** HorizontalPorts 左右双口连接面参数 Schema */
export const HorizontalPortsBoundaryParamsSchema = strictObject({
  gap: number().default(0).describe('Signed user-unit gap added to both half-axes of the boundary box.'),
  bias: number()
    .min(-1)
    .max(1)
    .default(0)
    .describe('Normalized vertical port offset in [-1, 1], from top (-1) to bottom (1).'),
}).describe('Horizontal left/right port boundary parameters.');

/** HorizontalPorts 连接面参数 */
export type HorizontalPortsBoundaryParams = ZodInfer<typeof HorizontalPortsBoundaryParamsSchema>;

/** VerticalPorts 上下双口连接面参数 Schema */
export const VerticalPortsBoundaryParamsSchema = strictObject({
  gap: number().default(0).describe('Signed user-unit gap added to both half-axes of the boundary box.'),
  bias: number()
    .min(-1)
    .max(1)
    .default(0)
    .describe('Normalized horizontal port offset in [-1, 1], from left (-1) to right (1).'),
}).describe('Vertical top/bottom port boundary parameters.');

/** VerticalPorts 连接面参数 */
export type VerticalPortsBoundaryParams = ZodInfer<typeof VerticalPortsBoundaryParamsSchema>;

/** Compass 八向罗盘端口连接面参数 Schema */
export const CompassBoundaryParamsSchema = GapBoundaryParamsSchema.describe(
  'Compass eight-way port boundary parameters.',
);

/** Compass 连接面参数 */
export type CompassBoundaryParams = ZodInfer<typeof CompassBoundaryParamsSchema>;

/** Capsule 胶囊包络连接面参数 Schema */
export const CapsuleBoundaryParamsSchema = strictObject({
  fit: zodEnum(BoundaryFit)
    .default(BoundaryFit.Tight)
    .describe('How the capsule envelope fits the visual shape: shape-aware tight envelope or AABB bounds.'),
  gap: number().default(0).describe('Signed user-unit gap added to both half-axes of the fitted capsule.'),
}).describe('Capsule (stadium) connection boundary parameters.');

/** Capsule 连接面参数 */
export type CapsuleBoundaryParams = ZodInfer<typeof CapsuleBoundaryParamsSchema>;

/** RoundedRect 圆角矩形连接面参数 Schema */
export const RoundedRectBoundaryParamsSchema = strictObject({
  radius: NonNegativeNumberSchema.default(8).describe('Corner radius in user units; clamped to half the shorter side.'),
  gap: number().default(0).describe('Signed user-unit gap added to both half-axes of the boundary box.'),
}).describe('Rounded rectangle connection boundary parameters.');

/** RoundedRect 连接面参数 */
export type RoundedRectBoundaryParams = ZodInfer<typeof RoundedRectBoundaryParamsSchema>;

/** SidePorts 按边多槽位连接面参数 Schema */
export const SidePortsBoundaryParamsSchema = strictObject({
  count: number()
    .int()
    .min(1)
    .max(16)
    .default(3)
    .describe('Number of evenly spaced port slots along each enabled side (1 to 16).'),
  sides: array(BoundaryPortSideSchema)
    .min(1)
    .default([Side.Top, Side.Right, Side.Bottom, Side.Left])
    .refine(items => new Set(items).size === items.length, { message: 'sides must not contain duplicate entries.' })
    .describe('Enabled box sides hosting evenly spaced ports.'),
  gap: number().default(0).describe('Signed user-unit gap added to both half-axes of the boundary box.'),
}).describe('Multi-slot perimeter port boundary parameters.');

/** SidePorts 连接面参数 */
export type SidePortsBoundaryParams = ZodInfer<typeof SidePortsBoundaryParamsSchema>;

/** PaddedRect 四向独立边距矩形连接面参数 Schema */
export const PaddedRectBoundaryParamsSchema = strictObject({
  top: number().default(0).describe('Signed user-unit margin applied to the top side.'),
  right: number().default(0).describe('Signed user-unit margin applied to the right side.'),
  bottom: number().default(0).describe('Signed user-unit margin applied to the bottom side.'),
  left: number().default(0).describe('Signed user-unit margin applied to the left side.'),
}).describe('Per-side padded rectangle connection boundary parameters.');

/** PaddedRect 连接面参数 */
export type PaddedRectBoundaryParams = ZodInfer<typeof PaddedRectBoundaryParamsSchema>;

/** Center 中心点连接面参数 Schema */
export const CenterBoundaryParamsSchema = strictObject({
  offsetX: number().default(0).describe('Horizontal offset from the node center in user units.'),
  offsetY: number().default(0).describe('Vertical offset from the node center in user units.'),
}).describe('Center point connection boundary parameters.');

/** Center 连接面参数 */
export type CenterBoundaryParams = ZodInfer<typeof CenterBoundaryParamsSchema>;
