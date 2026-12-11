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

/**
 * 从标记绘制上下文中提取路径图元共享的不透明度、虚线、线帽与阴影样式
 *
 * @param context 标记绘制上下文
 * @returns 共享的视觉样式字段集合
 */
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

/**
 * 构造无填充的纯描边路径图元
 *
 * 当上下文未指定 `lineJoin` 且调用方提供了备选拐角样式时，使用该备选值
 *
 * @param context 标记绘制上下文
 * @param commands 构成标记轮廓的路径命令序列
 * @param lineJoin 上下文未指定拐角样式时的回退值
 * @returns 纯描边路径图元
 */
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

/**
 * 构造带填充的路径图元
 *
 * @param context 标记绘制上下文
 * @param commands 构成标记轮廓的路径命令序列
 * @param stroke 描边样式，默认沿用 `context.stroke`
 * @returns 带填充的路径图元
 */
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

/**
 * 构造以标记局部坐标系中心 `(5, 5)` 为圆心的圆形图元
 *
 * @param context 标记绘制上下文
 * @param radius 圆半径
 * @param fill 填充样式
 * @param stroke 描边样式
 * @returns 圆形场景图元
 */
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

/**
 * 生成以标记中心为圆心的闭合正多边形路径命令
 *
 * @param sides 正多边形边数
 * @param radius 外接圆半径
 * @param startAngle 首个顶点的起始弧度
 * @param round 坐标舍入函数
 * @returns 闭合的正多边形路径命令序列
 */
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

/**
 * 解析空心默认标记在启用底色填充时的填充样式
 *
 * 未启用填充时返回 `'none'`；启用后若上下文填充为 `'none'`，则回退使用描边色
 *
 * @param context 标记绘制上下文
 * @param filled 是否启用圆形底色填充
 * @returns 实际应用的填充样式
 */
const resolveBackdropFill = (context: MarkEmitContext, filled: boolean): PathPrimitive['fill'] => {
  if (!filled) return 'none';
  return context.fill === 'none' ? context.stroke : context.fill;
};

/**
 * 解析混合实心与描边标记的外环描边样式，当未显式指定描边时回退使用填充色
 *
 * @param context 标记绘制上下文
 * @returns 实际应用的外环描边样式
 */
const resolveOutlineStroke = (context: MarkEmitContext): PathPrimitive['stroke'] =>
  context.stroke === 'none' ? context.fill : context.stroke;

/** 圆内加号路径标记定义，默认仅描边，可通过 `filled` 参数启用圆形底色填充 */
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

/** 圆内叉号路径标记定义，默认仅描边，可通过 `filled` 参数启用圆形底色填充 */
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

/** 辐射米字星路径标记定义，在标记中心绘制均匀分布的 6 条或 8 条过中心射线 */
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

/** 沿路径切向绘制的水平短横路径标记定义 */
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

/** 仅描边、采用圆角拐点的空心五角星路径标记定义 */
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

/** 刻度线路径标记定义，可绘制 1 至 3 条等长平行刻度线并配置倾角与中心间距 */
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

/** 多重沿线折角路径标记定义，沿路径切向绘制 1 至 3 个连续折角记号 */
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

/** 居中实心正三角形路径标记定义，主顶点朝向局部 X 轴正方向 */
export const triangleMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.Triangle,
  emit: context => {
    assertEmptyMarkParams(BuiltinExtensionMarkName.Triangle, context.params);
    return [filledPath(context, regularPolygonCommands(3, 4.5, 0, context.round))];
  },
});

/** 居中空心正三角形路径标记定义，主顶点朝向局部 X 轴正方向 */
export const openTriangleMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.OpenTriangle,
  hollow: true,
  emit: context => {
    assertEmptyMarkParams(BuiltinExtensionMarkName.OpenTriangle, context.params);
    return [strokePath(context, regularPolygonCommands(3, 4.5, 0, context.round), 'round')];
  },
});

/** 居中实心正五边形路径标记定义，主顶点朝向上方（局部 Y 轴负方向） */
export const pentagonMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.Pentagon,
  emit: context => {
    assertEmptyMarkParams(BuiltinExtensionMarkName.Pentagon, context.params);
    return [filledPath(context, regularPolygonCommands(5, 4.5, -Math.PI / 2, context.round))];
  },
});

/** 居中空心正五边形路径标记定义，主顶点朝向上方（局部 Y 轴负方向） */
export const openPentagonMarkDefinition = defineMark({
  name: BuiltinExtensionMarkName.OpenPentagon,
  hollow: true,
  emit: context => {
    assertEmptyMarkParams(BuiltinExtensionMarkName.OpenPentagon, context.params);
    return [strokePath(context, regularPolygonCommands(5, 4.5, -Math.PI / 2, context.round), 'round')];
  },
});

/** 半填充圆路径标记定义，绘制完整外圆轮廓并按 `side` 参数填充左、右、上或下半圆 */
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

/** 靶点路径标记定义，由外侧空心圆环与中心实心圆点叠加组成 */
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

/** 路径断口标记定义，绘制成对并列的双波浪线或双折线以表示路径省略或截断 */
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
