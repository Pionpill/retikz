import { BoundaryFit, Side } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import type { infer as ZodInfer } from 'zod';
import { array, number, strictObject, enum as zodEnum } from 'zod';

/** 校验允许布置多槽位端口的矩形边方向枚举 */
const BoundaryPortSideSchema = zodEnum([Side.Top, Side.Right, Side.Bottom, Side.Left]);

/** 仅包含统一留白参数 `gap` 的基础连接面参数 Schema */
const GapBoundaryParamsSchema = strictObject({
  gap: number().default(0).describe('Signed user-unit gap added to both half-axes of the boundary box.'),
});

/** 校验四向主轴端口连接面（`cardinal`）的参数，支持统一外扩或内缩留白 `gap` */
export const CardinalBoundaryParamsSchema = GapBoundaryParamsSchema.describe(
  'Cardinal four-way midpoint port boundary parameters.',
);

/** 校验并补齐默认值后的四向主轴端口连接面参数 */
export type CardinalBoundaryParams = ZodInfer<typeof CardinalBoundaryParamsSchema>;

/** 校验左右双端口连接面（`horizontalPorts`）的参数，支持留白 `gap` 与纵向位置偏移 `bias` */
export const HorizontalPortsBoundaryParamsSchema = strictObject({
  gap: number().default(0).describe('Signed user-unit gap added to both half-axes of the boundary box.'),
  bias: number()
    .min(-1)
    .max(1)
    .default(0)
    .describe('Normalized vertical port offset in [-1, 1], from top (-1) to bottom (1).'),
}).describe('Horizontal left/right port boundary parameters.');

/** 校验并补齐默认值后的左右双端口连接面参数 */
export type HorizontalPortsBoundaryParams = ZodInfer<typeof HorizontalPortsBoundaryParamsSchema>;

/** 校验上下双端口连接面（`verticalPorts`）的参数，支持留白 `gap` 与横向位置偏移 `bias` */
export const VerticalPortsBoundaryParamsSchema = strictObject({
  gap: number().default(0).describe('Signed user-unit gap added to both half-axes of the boundary box.'),
  bias: number()
    .min(-1)
    .max(1)
    .default(0)
    .describe('Normalized horizontal port offset in [-1, 1], from left (-1) to right (1).'),
}).describe('Vertical top/bottom port boundary parameters.');

/** 校验并补齐默认值后的上下双端口连接面参数 */
export type VerticalPortsBoundaryParams = ZodInfer<typeof VerticalPortsBoundaryParamsSchema>;

/** 校验八向罗盘端口连接面（`compass`）的参数，支持统一外扩或内缩留白 `gap` */
export const CompassBoundaryParamsSchema = GapBoundaryParamsSchema.describe(
  'Compass eight-way port boundary parameters.',
);

/** 校验并补齐默认值后的八向罗盘端口连接面参数 */
export type CompassBoundaryParams = ZodInfer<typeof CompassBoundaryParamsSchema>;

/** 校验胶囊外包络连接面（`capsule`）的参数，支持贴合模式 `fit` 与留白 `gap` */
export const CapsuleBoundaryParamsSchema = strictObject({
  fit: zodEnum(BoundaryFit)
    .default(BoundaryFit.Tight)
    .describe('How the capsule envelope fits the visual shape: shape-aware tight envelope or AABB bounds.'),
  gap: number().default(0).describe('Signed user-unit gap added to both half-axes of the fitted capsule.'),
}).describe('Capsule (stadium) connection boundary parameters.');

/** 校验并补齐默认值后的胶囊外包络连接面参数 */
export type CapsuleBoundaryParams = ZodInfer<typeof CapsuleBoundaryParamsSchema>;

/** 校验圆角矩形连接面（`roundedRect`）的参数，支持圆角半径 `radius` 与留白 `gap` */
export const RoundedRectBoundaryParamsSchema = strictObject({
  radius: NonNegativeNumberSchema.default(8).describe('Corner radius in user units; clamped to half the shorter side.'),
  gap: number().default(0).describe('Signed user-unit gap added to both half-axes of the boundary box.'),
}).describe('Rounded rectangle connection boundary parameters.');

/** 校验并补齐默认值后的圆角矩形连接面参数 */
export type RoundedRectBoundaryParams = ZodInfer<typeof RoundedRectBoundaryParamsSchema>;

/** 校验多槽位端口连接面（`sidePorts`）的参数，支持每边槽位数 `count`、启用边列表 `sides` 与留白 `gap` */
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

/** 校验并补齐默认值后的多槽位端口连接面参数 */
export type SidePortsBoundaryParams = ZodInfer<typeof SidePortsBoundaryParamsSchema>;

/** 校验四向独立边距矩形连接面（`paddedRect`）的参数，允许为四条边分别指定外扩或内缩距离 */
export const PaddedRectBoundaryParamsSchema = strictObject({
  top: number().default(0).describe('Signed user-unit margin applied to the top side.'),
  right: number().default(0).describe('Signed user-unit margin applied to the right side.'),
  bottom: number().default(0).describe('Signed user-unit margin applied to the bottom side.'),
  left: number().default(0).describe('Signed user-unit margin applied to the left side.'),
}).describe('Per-side padded rectangle connection boundary parameters.');

/** 校验并补齐默认值后的四向独立边距矩形连接面参数 */
export type PaddedRectBoundaryParams = ZodInfer<typeof PaddedRectBoundaryParamsSchema>;

/** 校验中心点连接面（`center`）的参数，支持相对于节点中心的局部偏移 `offsetX` 与 `offsetY` */
export const CenterBoundaryParamsSchema = strictObject({
  offsetX: number().default(0).describe('Horizontal offset from the node center in user units.'),
  offsetY: number().default(0).describe('Vertical offset from the node center in user units.'),
}).describe('Center point connection boundary parameters.');

/** 校验并补齐默认值后的中心点连接面参数 */
export type CenterBoundaryParams = ZodInfer<typeof CenterBoundaryParamsSchema>;
