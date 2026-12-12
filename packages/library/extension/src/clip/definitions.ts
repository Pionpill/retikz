import { defineClip } from '@retikz/core';
import type { PathCommand } from '@retikz/core';

import { CircleClipSchema, CompoundClipSchema, EllipseClipSchema, PathClipSchema, PolygonClipSchema } from './schema';
import type { IRCircleClip, IRCompoundClip, IREllipseClip, IRPathClip, IRPolygonClip } from './schema';

/** 圆形裁剪定义，将圆心与半径下沉为完整闭合圆弧路径，采用 `nonzero` 填充规则 */
export const circleClipDefinition = defineClip<IRCircleClip>({
  kind: 'circle',
  schema: CircleClipSchema,

  lower: (shape, context) => ({
    commands: [
      {
        kind: 'move',
        to: [context.round(shape.params.cx) + context.round(shape.params.r), context.round(shape.params.cy)],
      },
      { kind: 'arc', center: [shape.params.cx, shape.params.cy], radius: shape.params.r, startAngle: 0, endAngle: 360 },
      { kind: 'close' },
    ],
    fillRule: 'nonzero',
  }),
});

/** 椭圆裁剪定义，将中心与双半轴下沉为完整闭合椭圆弧路径，采用 `nonzero` 填充规则 */
export const ellipseClipDefinition = defineClip<IREllipseClip>({
  kind: 'ellipse',
  schema: EllipseClipSchema,

  lower: (shape, context) => ({
    commands: [
      {
        kind: 'move',
        to: [context.round(shape.params.cx) + context.round(shape.params.rx), context.round(shape.params.cy)],
      },
      {
        kind: 'ellipseArc',
        center: [shape.params.cx, shape.params.cy],
        radiusX: shape.params.rx,
        radiusY: shape.params.ry,
        startAngle: 0,
        endAngle: 360,
      },
      { kind: 'close' },
    ],
    fillRule: 'nonzero',
  }),
});

/** 多边形裁剪定义，将顶点序列依次连接并闭合为裁剪路径，采用 `nonzero` 填充规则 */
export const polygonClipDefinition = defineClip<IRPolygonClip>({
  kind: 'polygon',
  schema: PolygonClipSchema,

  lower: shape => {
    const { points } = shape.params;
    // 直接按索引填充最终命令数组，避免切片和映射产生两份临时数组
    const commands = new Array<PathCommand>(points.length + 1);
    commands[0] = { kind: 'move', to: points[0] };
    for (let index = 1; index < points.length; index++) commands[index] = { kind: 'line', to: points[index] };
    commands[points.length] = { kind: 'close' };
    return { commands, fillRule: 'nonzero' };
  },
});

/** 自定义路径裁剪定义，直接输出结构化路径命令，未指定 `fillRule` 时默认采用 `nonzero` */
export const pathClipDefinition = defineClip<IRPathClip>({
  kind: 'path',
  schema: PathClipSchema,

  lower: shape => ({ commands: shape.params.commands, fillRule: shape.params.fillRule ?? 'nonzero' }),
});

/** 复合裁剪定义，依次下沉并拼接所有子裁剪区域的路径命令，未指定 `fillRule` 时默认采用 `nonzero` */
export const compoundClipDefinition = defineClip<IRCompoundClip>({
  kind: 'compound',
  schema: CompoundClipSchema,

  lower: (shape, context) => ({
    commands: shape.params.children.flatMap(child => context.lower(child).commands),
    fillRule: shape.params.fillRule ?? 'nonzero',
  }),
});
