import {
  CssColorSchema,
  PaintValueSchema,
  GraphicOpacityValueSchema,
  GraphicEffectsSchema,
  NodeLayoutSchema,
  NodeSchema,
  NodeStrokeSchema,
  TextLayoutSchema,
  TextVisualSchema,
} from '@retikz/core';
import { NonBlankStringSchema, NonNegativeNumberSchema } from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { discriminatedUnion, enum as zodEnum, literal, number, strictObject } from 'zod';
import type { infer as ZodInfer } from 'zod';

import { CoordinateConnection, PolarInterpolation } from '../coordinate';
import { ChannelSchema, NodeEncodingSchema, Position2DEncodingSchema, PositionInputSchema } from '../encoding';
import { AnchorIdSchema, hasValidAnchorSource } from './anchor';
import { BuiltinPlotMark, markBase } from './base';
import { MarkNodeLabelListSchema } from './label';

/**
 * 区间图元单维区间来源类型常量
 * @description 指定每个坐标角色如何构造 `[lo, hi]` 区间：按分类带宽（`band`）、从基线延伸到值（`span`）、显式上下界字段（`extent`）、按权重连续累加（`proportional`）或占满坐标域（`full`）
 */
export const IntervalBoundKind = {
  /** 以位置通道为中心、以 band 比例尺带宽为宽度；配置 `group` 字段时可将带宽等分为子带（分组柱状图） */
  Band: 'band',
  /** 从基线（默认 `0`）延伸至位置通道值，适用于常规柱状图或径向柱状图 */
  Span: 'span',
  /** 由显式起止位置定义区间，适用于直方图、堆叠柱或累积饼图角度 */
  Extent: 'extent',
  /** 按数值权重字段累加生成连续变宽区间，适用于不等宽柱状图或马赛克图 */
  Proportional: 'proportional',
  /** 占满该坐标角色的完整坐标域，适用于极坐标饼图或环图的径向范围 */
  Full: 'full',
} as const;

/** 区间图元单维区间来源类型取值 */
export type IntervalBoundKind = ValueOf<typeof IntervalBoundKind>;

const BandBoundSchema = strictObject({
  kind: literal(IntervalBoundKind.Band).describe(
    'Band bound: center from the role position channel, width from the band scale bandwidth',
  ),
}).describe(
  'Band bound: a category band on this role (bar primary, heatmap axis, polar angle band); optional group → dodge sub-bands',
);

const SpanBoundSchema = strictObject({
  kind: literal(IntervalBoundKind.Span).describe('Span bound: from a baseline to the role position channel value'),
  baseline: number()
    .optional()
    .describe('Baseline the span starts from; the interval runs baseline→channel value. Default 0'),
}).describe('Span bound: baseline→value interval (bar height, radial-bar radius)');

const ExtentBoundSchema = strictObject({
  kind: literal(IntervalBoundKind.Extent).describe('Extent bound: an explicit interval read from two fields'),
}).describe('Extent bound: explicit [from, to] field interval (histogram bin / stacked bar / cumulative pie angle)');

const ProportionalBoundSchema = strictObject({
  kind: literal(IntervalBoundKind.Proportional).describe(
    'Proportional bound: contiguous intervals whose widths are driven by a numeric field',
  ),
}).describe('Proportional bound: contiguous variable-width intervals along this role (variable-width bar / mosaic)');

const FullBoundSchema = strictObject({
  kind: literal(IntervalBoundKind.Full).describe('Full bound: span the whole coordinate domain of this role'),
}).describe('Full bound: spans the role coordinate domain (pie / donut radius, inner→outer)');

/** 校验单个位置角色的带宽、跨度、显式边界、比例或全范围区间来源 */
export const IntervalBoundSchema = discriminatedUnion('kind', [
  BandBoundSchema,
  SpanBoundSchema,
  ExtentBoundSchema,
  ProportionalBoundSchema,
  FullBoundSchema,
]).describe('Single-role interval bound source: band / span / extent / proportional / full');

/** 校验二维区间构造模式，未声明模式由对应尺度推导 */
export const IntervalBoundsSchema = strictObject({
  x: IntervalBoundSchema.optional(),
  y: IntervalBoundSchema.optional(),
}).describe('Interval construction for x/y; omitted modes are inferred from role scales');

/** 校验由各角色区间与坐标系共同确定几何的区间标记 */
export const IntervalPropertiesSchema = strictObject({
  ...NodeStrokeSchema.shape,
  ...GraphicEffectsSchema.shape,
  ...TextLayoutSchema.shape,
  connection: zodEnum(CoordinateConnection).default(CoordinateConnection.Coordinate).optional(),
  color: CssColorSchema.optional(),
  bounds: IntervalBoundsSchema.optional().describe(
    'Per-role interval bounds keyed by coordinate role; omit to infer from the coordinate role',
  ),
  interpolation: zodEnum(PolarInterpolation)
    .optional()
    .describe('Polar2D cell-boundary override; omit to inherit the resolved coordinate interpolation'),
  fill: PaintValueSchema.optional().describe(
    'Interval cell fill: fixed CSS color, master color weight, or structured paint',
  ),
  opacity: GraphicOpacityValueSchema.optional(),
  padAngle: NonNegativeNumberSchema.optional().describe(
    'Angular gap in degrees applied to polar cells; each cell shrinks by half this angle on both sides before sector or chord-contour projection. Cartesian cells ignore it',
  ),
  pull: NonNegativeNumberSchema.optional().describe(
    'Static radial offset in user units for polar cells; moves the local projection center along the final mid angle before sector or chord-contour projection',
  ),
  anchorId: AnchorIdSchema.optional().describe(
    'Stable id rule written to each generated core interval Node; takes precedence over datumIdField for the node id',
  ),
  font: TextVisualSchema.shape.font,
  padding: NodeLayoutSchema.shape.padding,
  margin: NodeLayoutSchema.shape.margin,
  scale: NodeSchema.shape.scale,
  boundary: NodeSchema.shape.boundary,
  cornerRadius: NodeSchema.shape.cornerRadius,
  label: MarkNodeLabelListSchema.optional().describe(
    'Node-host label: lowered onto each datum Node.label (core border-relative placement)',
  ),
}).describe('Fixed interval construction rules and appearance');

/** 校验区间角色的字段来源 */
export const IntervalBoundEncodingSchema = strictObject({
  group: NonBlankStringSchema.optional(),
  from: PositionInputSchema.optional(),
  to: PositionInputSchema.optional(),
  weight: NonBlankStringSchema.optional(),
});

/** 校验数据区间的位置、分组与边界编码 */
export const IntervalMarkEncodingSchema = NodeEncodingSchema.extend({
  anchorId: NonBlankStringSchema.optional(),
  position: Position2DEncodingSchema.omit({ z: true }).partial().optional(),
  series: NonBlankStringSchema.optional(),
  bounds: strictObject({
    x: IntervalBoundEncodingSchema.optional(),
    y: IntervalBoundEncodingSchema.optional(),
  }).optional(),
  pull: ChannelSchema.optional(),
});

/** 校验按坐标角色区间生成的数据图元 */
export const IntervalMarkSchema = strictObject({
  ...markBase,
  type: literal(BuiltinPlotMark.Interval),
  encodings: IntervalMarkEncodingSchema.optional(),
  properties: IntervalPropertiesSchema.optional(),
})
  .refine(hasValidAnchorSource, {
    path: ['properties', 'anchorId'],
    message: 'anchorId requires exactly one of field, template, or generator',
  })
  .describe('Data interval mark');

/** 区间图元单个坐标角色的区间来源配置 */
export type IRPlotIntervalBound = ZodInfer<typeof IntervalBoundSchema>;

/** 区间图元按坐标角色声明的区间来源配置 */
export type IRPlotIntervalBounds = ZodInfer<typeof IntervalBoundsSchema>;

/** 区间图元 IR，用于绘制柱状图、直方图、热力图、径向柱或饼环图 */
export type IRPlotIntervalMark = ZodInfer<typeof IntervalMarkSchema>;
