import type { MarkEmitContext, PathCommand, PathPrimitive, ScenePrimitive } from '@retikz/core';
import { Side, defineMark } from '@retikz/core';

import { BuiltinExtensionMarkName } from './constants';
import {
  AsteriskMarkParamsSchema,
  BreakMarkParamsSchema,
  ChevronsMarkParamsSchema,
  HalfCircleMarkParamsSchema,
  OplusMarkParamsSchema,
  OtimesMarkParamsSchema,
  TicksMarkParamsSchema,
  assertEmptyMarkParams,
  parseMarkParams,
} from './schema';

const MARK_CENTER = 5;
const OUTER_CIRCLE_RADIUS = 4.25;

/** 提取标记图元共享的描边与特效样式 */
const sharedVisualStyle = (
  context: MarkEmitContext,
): Pick<
  PathPrimitive,
  | 'fillOpacity'
  | 'strokeOpacity'
  | 'blendMode'
  | 'shadow'
  | 'fillRule'
  | 'lineCap'
  | 'lineJoin'
  | 'dashPattern'
  | 'dashOffset'
> => ({
  fillOpacity: context.fillOpacity,
  strokeOpacity: context.strokeOpacity,
  blendMode: context.blendMode,
  shadow: context.shadow,
  fillRule: context.fillRule,
  lineCap: context.lineCap,
  lineJoin: context.lineJoin,
  dashPattern: context.dashPattern,
  dashOffset: context.dashOffset,
});

/** 构造纯描边路径图元 */
const strokePath = (
  context: MarkEmitContext,
  commands: Array<PathCommand>,
  lineJoin?: PathPrimitive['lineJoin'],
): PathPrimitive => ({
  type: 'path',
  commands,
  fill: 'none',
  stroke: context.stroke,
  strokeWidth: context.strokeWidth,
  ...sharedVisualStyle(context),
  ...(lineJoin !== undefined && context.lineJoin === undefined ? { lineJoin } : {}),
});

/** 构造填充路径图元 */
const filledPath = (
  context: MarkEmitContext,
  commands: Array<PathCommand>,
  stroke: PathPrimitive['stroke'] = context.stroke,
): PathPrimitive => ({
  type: 'path',
  commands,
  fill: context.fill,
  stroke,
  strokeWidth: context.strokeWidth,
  ...sharedVisualStyle(context),
});

/** 构造以标记中心为圆心的圆形图元 */
const centeredCircle = (
  context: MarkEmitContext,
  radius: number,
  fill: PathPrimitive['fill'],
  stroke: PathPrimitive['stroke'],
): ScenePrimitive => ({
  type: 'ellipse',
  cx: MARK_CENTER,
  cy: MARK_CENTER,
  rx: context.round(radius),
  ry: context.round(radius),
  fill,
  stroke,
  strokeWidth: context.strokeWidth,
  fillOpacity: context.fillOpacity,
  strokeOpacity: context.strokeOpacity,
  blendMode: context.blendMode,
  shadow: context.shadow,
  dashPattern: context.dashPattern,
  dashOffset: context.dashOffset,
  lineCap: context.lineCap,
  lineJoin: context.lineJoin,
});

/** 生成居中正多边形的闭合命令列表 */
const regularPolygonCommands = (
  sides: number,
  radius: number,
  startAngle: number,
  round: (value: number) => number,
): Array<PathCommand> => {
  const commands: Array<PathCommand> = [];
  const step = (Math.PI * 2) / sides;
  for (let index = 0; index < sides; index++) {
    const angle = startAngle + index * step;
    commands.push({
      kind: index === 0 ? 'move' : 'line',
      to: [round(MARK_CENTER + Math.cos(angle) * radius), round(MARK_CENTER + Math.sin(angle) * radius)],
    });
  }
  commands.push({ kind: 'close' });
  return commands;
};

/** 实心填充底色解析：当标记处于空心默认模式时回退使用描边色 */
const resolveBackdropFill = (context: MarkEmitContext, filled: boolean): PathPrimitive['fill'] => {
  if (!filled) return 'none';
  return context.fill === 'none' ? context.stroke : context.fill;
};

/** 混合实心/描边标记的外环描边解析：当未显式指定描边时回退使用填充色 */
const resolveOutlineStroke = (context: MarkEmitContext): PathPrimitive['stroke'] =>
  context.stroke === 'none' ? context.fill : context.stroke;

/** 圆内加号标记（⊕） */
export const oplusMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.Oplus,
  hollow: true,
  emit: context => {
    const params = parseMarkParams(BuiltinExtensionMarkName.Oplus, OplusMarkParamsSchema, context.params);
    const min = context.round(MARK_CENTER - OUTER_CIRCLE_RADIUS);
    const max = context.round(MARK_CENTER + OUTER_CIRCLE_RADIUS);
    return [
      centeredCircle(context, OUTER_CIRCLE_RADIUS, resolveBackdropFill(context, params.filled), context.stroke),
      strokePath(context, [
        { kind: 'move', to: [min, MARK_CENTER] },
        { kind: 'line', to: [max, MARK_CENTER] },
        { kind: 'move', to: [MARK_CENTER, min] },
        { kind: 'line', to: [MARK_CENTER, max] },
      ]),
    ];
  },
});

/** 圆内叉号标记（⊗） */
export const otimesMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.Otimes,
  hollow: true,
  emit: context => {
    const params = parseMarkParams(BuiltinExtensionMarkName.Otimes, OtimesMarkParamsSchema, context.params);
    const diag = OUTER_CIRCLE_RADIUS * Math.SQRT1_2;
    const min = context.round(MARK_CENTER - diag);
    const max = context.round(MARK_CENTER + diag);
    return [
      centeredCircle(context, OUTER_CIRCLE_RADIUS, resolveBackdropFill(context, params.filled), context.stroke),
      strokePath(context, [
        { kind: 'move', to: [min, min] },
        { kind: 'line', to: [max, max] },
        { kind: 'move', to: [min, max] },
        { kind: 'line', to: [max, min] },
      ]),
    ];
  },
});

/** 辐射米字星标记（6 线或 8 线） */
export const asteriskMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.Asterisk,
  hollow: true,
  emit: context => {
    const params = parseMarkParams(BuiltinExtensionMarkName.Asterisk, AsteriskMarkParamsSchema, context.params);
    const diameterCount = params.rays / 2;
    const step = Math.PI / diameterCount;
    const commands: Array<PathCommand> = [];
    for (let index = 0; index < diameterCount; index++) {
      const angle = -Math.PI / 2 + index * step;
      const dx = Math.cos(angle) * OUTER_CIRCLE_RADIUS;
      const dy = Math.sin(angle) * OUTER_CIRCLE_RADIUS;
      commands.push(
        { kind: 'move', to: [context.round(MARK_CENTER - dx), context.round(MARK_CENTER - dy)] },
        { kind: 'line', to: [context.round(MARK_CENTER + dx), context.round(MARK_CENTER + dy)] },
      );
    }

    return [strokePath(context, commands)];
  },
});

/** 沿切向水平短横标记（-） */
export const dashMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.Dash,
  hollow: true,
  emit: context => {
    assertEmptyMarkParams(BuiltinExtensionMarkName.Dash, context.params);
    return [
      strokePath(context, [
        { kind: 'move', to: [1, MARK_CENTER] },
        { kind: 'line', to: [9, MARK_CENTER] },
      ]),
    ];
  },
});

/** 空心五角星标记 */
export const openStarMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.OpenStar,
  hollow: true,
  emit: context => {
    assertEmptyMarkParams(BuiltinExtensionMarkName.OpenStar, context.params);
    const commands: Array<PathCommand> = [];
    for (let index = 0; index < 10; index++) {
      const angle = -Math.PI / 2 + (index * Math.PI) / 5;
      const radius = index % 2 === 0 ? 4.5 : 2;
      commands.push({
        kind: index === 0 ? 'move' : 'line',
        to: [
          context.round(MARK_CENTER + Math.cos(angle) * radius),
          context.round(MARK_CENTER + Math.sin(angle) * radius),
        ],
      });
    }
    commands.push({ kind: 'close' });
    return [strokePath(context, commands, 'round')];
  },
});

/** 等长 / 位宽刻度线标记（支持 1–3 条、倾角与间距） */
export const ticksMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.Ticks,
  hollow: true,
  emit: context => {
    const params = parseMarkParams(BuiltinExtensionMarkName.Ticks, TicksMarkParamsSchema, context.params);
    const halfLength = 4;
    const rad = (params.angle * Math.PI) / 180;
    const dx = Math.sin(rad) * halfLength;
    const dy = Math.cos(rad) * halfLength;
    const commands: Array<PathCommand> = [];
    for (let index = 0; index < params.count; index++) {
      const cx = MARK_CENTER + (index - (params.count - 1) / 2) * params.spacing;
      commands.push(
        { kind: 'move', to: [context.round(cx - dx), context.round(MARK_CENTER - dy)] },
        { kind: 'line', to: [context.round(cx + dx), context.round(MARK_CENTER + dy)] },
      );
    }

    return [strokePath(context, commands)];
  },
});

/** 多重沿线折角记号（> / >> / >>>） */
export const chevronsMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.Chevrons,
  hollow: true,
  emit: context => {
    const params = parseMarkParams(BuiltinExtensionMarkName.Chevrons, ChevronsMarkParamsSchema, context.params);
    const commands: Array<PathCommand> = [];
    for (let index = 0; index < params.count; index++) {
      const cx = MARK_CENTER + (index - (params.count - 1) / 2) * params.spacing;
      commands.push(
        { kind: 'move', to: [context.round(cx - 1.5), 1.5] },
        { kind: 'line', to: [context.round(cx + 1.5), MARK_CENTER] },
        { kind: 'line', to: [context.round(cx - 1.5), 8.5] },
      );
    }

    return [strokePath(context, commands, 'round')];
  },
});

/** 居中实心正三角形标记（顶点朝局部 +x） */
export const triangleMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.Triangle,
  emit: context => {
    assertEmptyMarkParams(BuiltinExtensionMarkName.Triangle, context.params);
    return [filledPath(context, regularPolygonCommands(3, 4.5, 0, context.round))];
  },
});

/** 居中空心正三角形标记 */
export const openTriangleMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.OpenTriangle,
  hollow: true,
  emit: context => {
    assertEmptyMarkParams(BuiltinExtensionMarkName.OpenTriangle, context.params);
    return [strokePath(context, regularPolygonCommands(3, 4.5, 0, context.round), 'round')];
  },
});

/** 居中实心正五边形标记 */
export const pentagonMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.Pentagon,
  emit: context => {
    assertEmptyMarkParams(BuiltinExtensionMarkName.Pentagon, context.params);
    return [filledPath(context, regularPolygonCommands(5, 4.5, -Math.PI / 2, context.round))];
  },
});

/** 居中空心正五边形标记 */
export const openPentagonMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.OpenPentagon,
  hollow: true,
  emit: context => {
    assertEmptyMarkParams(BuiltinExtensionMarkName.OpenPentagon, context.params);
    return [strokePath(context, regularPolygonCommands(5, 4.5, -Math.PI / 2, context.round), 'round')];
  },
});

/** 半填充圆标记（支持 left / right / top / bottom 四向半填充） */
export const halfCircleMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.HalfCircle,
  emit: context => {
    const params = parseMarkParams(BuiltinExtensionMarkName.HalfCircle, HalfCircleMarkParamsSchema, context.params);
    const r = context.round(OUTER_CIRCLE_RADIUS);
    let startPoint: [number, number];
    let startAngle: number;
    let endAngle: number;

    switch (params.side) {
      case Side.Left:
        startPoint = [MARK_CENTER, context.round(MARK_CENTER + r)];
        startAngle = 90;
        endAngle = 270;
        break;
      case Side.Right:
        startPoint = [MARK_CENTER, context.round(MARK_CENTER - r)];
        startAngle = -90;
        endAngle = 90;
        break;
      case Side.Top:
        startPoint = [context.round(MARK_CENTER - r), MARK_CENTER];
        startAngle = 180;
        endAngle = 360;
        break;
      case Side.Bottom:
        startPoint = [context.round(MARK_CENTER + r), MARK_CENTER];
        startAngle = 0;
        endAngle = 180;
        break;
    }

    return [
      filledPath(
        context,
        [
          { kind: 'move', to: startPoint },
          { kind: 'arc', center: [MARK_CENTER, MARK_CENTER], radius: r, startAngle, endAngle },
          { kind: 'close' },
        ],
        'none',
      ),
      centeredCircle(context, OUTER_CIRCLE_RADIUS, 'none', resolveOutlineStroke(context)),
    ];
  },
});

/** 靶点标记（外空心圆环 + 内实心圆点） */
export const bullseyeMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.Bullseye,
  emit: context => {
    assertEmptyMarkParams(BuiltinExtensionMarkName.Bullseye, context.params);
    return [
      centeredCircle(context, OUTER_CIRCLE_RADIUS, 'none', resolveOutlineStroke(context)),
      centeredCircle(context, 2, context.fill, 'none'),
    ];
  },
});

/** 路径断口标记（成对并列的双波浪或双折线） */
export const breakMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.BreakMark,
  hollow: true,
  emit: context => {
    const params = parseMarkParams(BuiltinExtensionMarkName.BreakMark, BreakMarkParamsSchema, context.params);
    const centers = [3.5, 6.5];
    const commands: Array<PathCommand> = [];

    for (const cx of centers) {
      if (params.style === 'wave') {
        commands.push(
          { kind: 'move', to: [context.round(cx), 1] },
          {
            kind: 'cubic',
            control1: [context.round(cx + 1.4), 3],
            control2: [context.round(cx - 1.4), 7],
            to: [context.round(cx), 9],
          },
        );
      } else {
        commands.push(
          { kind: 'move', to: [context.round(cx), 1] },
          { kind: 'line', to: [context.round(cx + 1.1), context.round(11 / 3)] },
          { kind: 'line', to: [context.round(cx - 1.1), context.round(19 / 3)] },
          { kind: 'line', to: [context.round(cx), 9] },
        );
      }
    }

    return [strokePath(context, commands, 'round')];
  },
});
