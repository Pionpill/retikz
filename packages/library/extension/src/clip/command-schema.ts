import { PositionSchema } from '@retikz/core';
import { PositiveNumberSchema } from '@retikz/foundation';
import { number, boolean, discriminatedUnion, literal, strictObject } from 'zod';

/** 校验将子路径起点移动到目标坐标的裁剪路径命令 */
const MovePathClipCommandSchema = strictObject({
  kind: literal('move').describe('Discriminator for move path commands.'),
  to: PositionSchema.describe('Move target point.'),
});

/** 校验绘制直线段至目标坐标的裁剪路径命令 */
const LinePathClipCommandSchema = strictObject({
  kind: literal('line').describe('Discriminator for line path commands.'),
  to: PositionSchema.describe('Line target point.'),
});

/** 校验单控制点二次贝塞尔曲线的裁剪路径命令 */
const QuadPathClipCommandSchema = strictObject({
  kind: literal('quad').describe('Discriminator for quadratic Bezier path commands.'),
  control: PositionSchema.describe('Quadratic Bezier control point.'),
  to: PositionSchema.describe('Quadratic Bezier target point.'),
});

/** 校验双控制点三次贝塞尔曲线的裁剪路径命令 */
const CubicPathClipCommandSchema = strictObject({
  kind: literal('cubic').describe('Discriminator for cubic Bezier path commands.'),
  control1: PositionSchema.describe('First cubic Bezier control point.'),
  control2: PositionSchema.describe('Second cubic Bezier control point.'),
  to: PositionSchema.describe('Cubic Bezier target point.'),
});

/** 校验由圆心、正半径、起止角度与绘制方向组成的圆弧裁剪命令 */
const ArcPathClipCommandSchema = strictObject({
  kind: literal('arc').describe('Discriminator for circular arc path commands.'),
  center: PositionSchema.describe('Arc center point.'),
  radius: PositiveNumberSchema.describe('Arc radius in user units.'),
  startAngle: number().describe('Arc start angle in degrees.'),
  endAngle: number().describe('Arc end angle in degrees.'),
  counterClockwise: boolean().optional().describe('Whether to draw counter-clockwise.'),
});

/** 校验由中心、双轴正半径、可选旋转角、起止角度与绘制方向组成的椭圆弧裁剪命令 */
const EllipseArcPathClipCommandSchema = strictObject({
  kind: literal('ellipseArc').describe('Discriminator for elliptical arc path commands.'),
  center: PositionSchema.describe('Ellipse arc center point.'),
  radiusX: PositiveNumberSchema.describe('Ellipse arc x radius in user units.'),
  radiusY: PositiveNumberSchema.describe('Ellipse arc y radius in user units.'),
  rotation: number().optional().describe('Ellipse rotation in degrees.'),
  startAngle: number().describe('Ellipse arc start angle in degrees.'),
  endAngle: number().describe('Ellipse arc end angle in degrees.'),
  counterClockwise: boolean().optional().describe('Whether to draw counter-clockwise.'),
});

/** 校验闭合当前子路径的裁剪路径命令 */
const ClosePathClipCommandSchema = strictObject({
  kind: literal('close').describe('Discriminator for close-path commands.'),
});

/**
 * 校验路径裁剪中使用的单条结构化绘图命令
 * @description 按 `kind` 字段区分移动、直线、二次贝塞尔、三次贝塞尔、圆弧、椭圆弧与闭合七类命令
 */
export const PathClipCommandSchema = discriminatedUnion('kind', [
  MovePathClipCommandSchema,
  LinePathClipCommandSchema,
  QuadPathClipCommandSchema,
  CubicPathClipCommandSchema,
  ArcPathClipCommandSchema,
  EllipseArcPathClipCommandSchema,
  ClosePathClipCommandSchema,
]).describe('Structured command authored in a path clip input.');
