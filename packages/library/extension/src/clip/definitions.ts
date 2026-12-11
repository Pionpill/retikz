import { defineClip } from '@retikz/core';
import type { PathCommand } from '@retikz/core';

import { CircleClipSchema, CompoundClipSchema, EllipseClipSchema, PathClipSchema, PolygonClipSchema } from './schema';
import type { IRCircleClip, IRCompoundClip, IREllipseClip, IRPathClip, IRPolygonClip } from './schema';

/** Extension 提供的完整圆形裁剪 Definition */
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

/** Extension 提供的完整椭圆裁剪 Definition */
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

/** Extension 提供的完整多边形裁剪 Definition */
export const polygonClipDefinition = defineClip<IRPolygonClip>({
  kind: 'polygon',
  schema: PolygonClipSchema,

  lower: shape => {
    const { points } = shape.params;
    // ⚡直接填写最终命令，避免切片和映射产生两份临时数组。
    const commands = new Array<PathCommand>(points.length + 1);
    commands[0] = { kind: 'move', to: points[0] };
    for (let index = 1; index < points.length; index++) commands[index] = { kind: 'line', to: points[index] };
    commands[points.length] = { kind: 'close' };
    return { commands, fillRule: 'nonzero' };
  },
});

/** Extension 提供的完整路径裁剪 Definition */
export const pathClipDefinition = defineClip<IRPathClip>({
  kind: 'path',
  schema: PathClipSchema,

  lower: shape => ({ commands: shape.params.commands, fillRule: shape.params.fillRule ?? 'nonzero' }),
});

/** Extension 提供的完整复合裁剪 Definition */
export const compoundClipDefinition = defineClip<IRCompoundClip>({
  kind: 'compound',
  schema: CompoundClipSchema,

  lower: (shape, context) => ({
    commands: shape.params.children.flatMap(child => context.lower(child).commands),
    fillRule: shape.params.fillRule ?? 'nonzero',
  }),
});
