import type { ValueOf } from '@retikz/foundation';
import { NonNegativeNumberSchema, NormalizedFractionSchema, PositiveNumberSchema } from '@retikz/foundation';
import type { RefinementCtx, ZodType, infer as ZodInfer } from 'zod';
import { array, discriminatedUnion, literal, number, strictObject, union, enum as zodEnum } from 'zod';

import {
  DEFAULT_BEND_ANGLE,
  DEFAULT_BEND_IN_ANGLE,
  DEFAULT_BEND_LOOSENESS,
  DEFAULT_BEND_OUT_ANGLE,
} from '../../shared/geometry';
import { PositionSchema } from '../position/position';
import { NodeTargetSchema } from '../position/target';
import type { IRPathLabel } from './label';
import { PathLabelSchema } from './label';
import { TargetSchema } from './target';

/** 折线路径采用的水平与垂直分段顺序 */
export const FoldStepVia = {
  /** 先水平后垂直 */
  HorizontalThenVertical: '-|',
  /** 先垂直后水平 */
  VerticalThenHorizontal: '|-',
  /** 水平、垂直、水平三段连接 */
  HorizontalVerticalHorizontal: '-|-',
  /** 垂直、水平、垂直三段连接 */
  VerticalHorizontalVertical: '|-|',
} as const;

/** bend step 相对起终点方向的弯曲侧 */
export const BendDirection = {
  /** 向视觉左侧弯曲 */
  Left: 'left',
  /** 向视觉右侧弯曲 */
  Right: 'right',
} as const;

/** 圆或椭圆路径的闭合方式 */
export const CirclePathCloseMode = {
  /** 完整圆或椭圆，不指定起止角 */
  Closed: 'closed',
  /** 以弦连接弧段两端 */
  Chord: 'chord',
  /** 保持弧段开放 */
  Open: 'open',
  /** 连接到圆心形成扇形 */
  Sector: 'sector',
} as const;

export type FoldStepVia = ValueOf<typeof FoldStepVia>;

/** bend step 弯曲侧取值 */
export type BendDirection = ValueOf<typeof BendDirection>;

/** 圆或椭圆路径的闭合方式取值 */
export type CirclePathCloseMode = ValueOf<typeof CirclePathCloseMode>;

/** 校验只移动路径游标、不绘制线段的动作 */
export const MoveStepSchema = strictObject({
  type: literal('step'),
  kind: literal('move'),
  to: TargetSchema,
}).describe('Move action: relocate the path cursor without drawing');

/** 校验从当前游标向目标绘制直线的动作 */
export const LineStepSchema = strictObject({
  type: literal('step'),
  kind: literal('line'),
  to: TargetSchema,
  label: PathLabelSchema.optional(),
}).describe('Line action: straight-line segment from cursor to target');

/** 校验轴向直线支持的笛卡尔位置或节点目标 */
export const AxisLineTargetSchema = union([PositionSchema, NodeTargetSchema]);

/** 校验将目标投影到宿主局部单轴后绘制直线的动作 */
export const AxisLineStepSchema = strictObject({
  type: literal('step'),
  kind: literal('axis-line'),
  axis: zodEnum(['horizontal', 'vertical']).describe('Local host axis preserved by the projected segment.'),
  to: AxisLineTargetSchema,
  label: PathLabelSchema.optional(),
}).describe('Axis-line action: project a target to one local host axis and draw one straight segment.');

/** 折线路径步骤共用的终点和标签字段 */
const foldStepCommonShape = {
  type: literal('step'),
  kind: literal('fold').describe('Folded orthogonal segment from cursor to target.'),
  to: TargetSchema,
  label: PathLabelSchema.optional().describe(
    'Edge label attached to this folded segment; positioned along the corresponding leg by `position`.',
  ),
};

/** 校验只有一个拐点的折线路径步骤 */
const TwoLegFoldStepSchema = strictObject({
  ...foldStepCommonShape,
  via: zodEnum([FoldStepVia.HorizontalThenVertical, FoldStepVia.VerticalThenHorizontal]).describe(
    'Two-leg direction: `-|` is horizontal then vertical; `|-` is vertical then horizontal.',
  ),
});

/** 校验有两个拐点的折线路径步骤 */
const ThreeLegFoldStepSchema = strictObject({
  ...foldStepCommonShape,
  via: zodEnum([FoldStepVia.HorizontalVerticalHorizontal, FoldStepVia.VerticalHorizontalVertical]).describe(
    'Three-leg direction: `-|-` is H-V-H; `|-|` is V-H-V.',
  ),
  fraction: NormalizedFractionSchema.optional().describe(
    'Normalized position of the middle leg. Omitted fields compile as 0.5.',
  ),
});

/** 校验由 via 选择两段或三段结构的正交折线动作 */
export const FoldStepSchema = discriminatedUnion('via', [TwoLegFoldStepSchema, ThreeLegFoldStepSchema]).describe(
  'Fold action: a strict two-leg or three-leg orthogonal segment selected by `via`.',
);

/** 校验闭合当前子路径至起点的动作，不接受终点字段 */
export const CycleStepSchema = strictObject({
  type: literal('step'),
  kind: literal('cycle'),
}).describe('Close the current subpath back to its most recent move target.');

/** 校验由一个控制点决定弯曲形状的二次贝塞尔动作 */
export const CurveStepSchema = strictObject({
  type: literal('step'),
  kind: literal('curve'),
  to: TargetSchema,
  control: PositionSchema,
  label: PathLabelSchema.optional(),
}).describe('Curve action: quadratic Bezier; one control point shapes the bend');

/** 校验由两个控制点分别控制两端切线的三次贝塞尔动作 */
export const CubicStepSchema = strictObject({
  type: literal('step'),
  kind: literal('cubic'),
  to: TargetSchema,
  control1: PositionSchema.describe('First control point (influences the start tangent)'),
  control2: PositionSchema.describe('Second control point (influences the end tangent)'),
  label: PathLabelSchema.optional(),
}).describe('Cubic action: cubic Bezier; two control points give precise tangent control at both ends');

/** 对称 bend 角度的权威约束与默认 */
export const BendAngleSchema = number()
  .gt(-180)
  .lt(180)
  .describe('Symmetric bend angle in degrees; negative values reverse the side. Defaults to 30.')
  .default(DEFAULT_BEND_ANGLE);

/** 切线 bend 出射角的权威约束与默认 */
export const BendOutAngleSchema = number()
  .describe(
    'Absolute outgoing tangent angle in screen coordinates (positive toward +y). Either tangent angle activates tangent mode and overrides symmetric bend parameters. Defaults to 0.',
  )
  .default(DEFAULT_BEND_OUT_ANGLE);

/** 切线 bend 入射角的权威约束与默认 */
export const BendInAngleSchema = number()
  .describe(
    'Absolute incoming tangent angle in screen coordinates, measured from the endpoint toward its control point. Either tangent angle activates tangent mode. Defaults to 180.',
  )
  .default(DEFAULT_BEND_IN_ANGLE);

/** 切线 bend 松弛度的权威约束与默认 */
export const BendLoosenessSchema = PositiveNumberSchema.describe(
  'Control-point distance multiplier used only in tangent mode; does not activate tangent mode by itself. Defaults to 1.',
).default(DEFAULT_BEND_LOOSENESS);

/** 校验在编译时计算控制点的弯曲路径简写 */
export const BendStepSchema = strictObject({
  type: literal('step'),
  kind: literal('bend'),
  to: TargetSchema,
  bendDirection: zodEnum(BendDirection)
    .optional()
    .describe('Bend side relative to the from-to direction. Ignored when either outAngle or inAngle is provided.'),
  bendAngle: BendAngleSchema.unwrap().optional(),
  outAngle: BendOutAngleSchema.unwrap().optional(),
  inAngle: BendInAngleSchema.unwrap().optional(),
  looseness: BendLoosenessSchema.unwrap().optional(),
  label: PathLabelSchema.optional(),
}).describe('Bend action: shorthand for an arc-like cubic; control points computed at compile time');
const StepAnisotropicRadiusSchema = strictObject({
  x: PositiveNumberSchema.describe('Horizontal radius in user units.'),
  y: PositiveNumberSchema.describe('Vertical radius in user units.'),
});
const StepRadiusSchema = union([PositiveNumberSchema, StepAnisotropicRadiusSchema]);

/** 检查局部圆弧的起止角是否成对，以及是否与整圈闭合冲突 */
const refinePartialAngles = (
  step: { startAngle?: number; endAngle?: number; closed?: string },
  ctx: RefinementCtx,
  kind: 'circlePath' | 'ellipsePath',
): void => {
  const hasStart = step.startAngle !== undefined;
  const hasEnd = step.endAngle !== undefined;
  if (hasStart !== hasEnd) {
    ctx.addIssue({
      code: 'custom',
      path: hasStart ? ['endAngle'] : ['startAngle'],
      message: `${kind} requires startAngle and endAngle together`,
    });
  }

  if (step.closed === 'closed' && (hasStart || hasEnd)) {
    ctx.addIssue({
      code: 'custom',
      path: ['closed'],
      message: `${kind} closed:'closed' is only valid without angles`,
    });
  }
};

/** 校验从路径游标出发的圆弧或椭圆弧动作 */
export const ArcStepSchema = strictObject({
  type: literal('step'),
  kind: literal('arc'),
  startAngle: number().describe('Degrees clockwise from +x (90° points down).'),
  endAngle: number().describe('Arc end angle in degrees; sweep direction inferred from startAngle vs endAngle'),
  radius: StepRadiusSchema.describe('Arc radius. Number creates a circular arc; `{ x, y }` creates an elliptical arc.'),
  center: TargetSchema.optional().describe('Explicit arc center. Omitted fields use the current cursor as center.'),
  label: PathLabelSchema.optional(),
}).describe(
  'Arc action: circular or elliptical arc around a center (cursor by default, or explicit). Pen is left at the arc endpoint.',
);

/** 校验圆形路径步骤的基本字段 */
const CirclePathStepBaseSchema = strictObject({
  type: literal('step'),
  kind: literal('circlePath').describe(
    'Circle centered at the cursor. Without angles, emits a full circle; with angles, emits a partial arc closed by `closed`.',
  ),
  radius: PositiveNumberSchema.describe('Circle radius in user units'),
  startAngle: number()
    .optional()
    .describe(
      'Partial-circle start angle in degrees (same convention as arc: 0°=+x, 90°=+y screen-down). Give both startAngle and endAngle for a partial circle, or neither for a full circle.',
    ),
  endAngle: number()
    .optional()
    .describe('Partial-circle end angle in degrees; sweep direction inferred from startAngle vs endAngle.'),
  closed: zodEnum(CirclePathCloseMode)
    .optional()
    .describe('Closing mode for a circle path: closed, chord, sector, or open. With angles, omitted fields use chord.'),
  label: PathLabelSchema.optional(),
}).describe(
  'Circle subpath. The next step starts at the center after a full circle or sector, at the arc start after a chord, or at the arc end when open.',
);

/** 校验以游标为圆心的圆路径；局部圆弧必须同时给出起止角 */
export const CirclePathStepSchema = CirclePathStepBaseSchema.superRefine((step, ctx) =>
  refinePartialAngles(step, ctx, 'circlePath'),
);

/** 校验椭圆路径步骤的基本字段 */
const EllipsePathStepBaseSchema = strictObject({
  type: literal('step'),
  kind: literal('ellipsePath').describe(
    'Ellipse subpath centered only at the current cursor. For an elliptical arc centered on another point or named target, use arc with center.',
  ),
  radius: StepAnisotropicRadiusSchema.describe('Ellipse radius object `{ x, y }` in user units.'),
  startAngle: number()
    .optional()
    .describe(
      'Partial-ellipse start angle in degrees (parametric, same convention as arc). Give both startAngle and endAngle for a partial ellipse, or neither for a full ellipse.',
    ),
  endAngle: number().optional().describe('Partial-ellipse end angle in degrees.'),
  closed: zodEnum(CirclePathCloseMode)
    .optional()
    .describe(
      'Closing mode for an ellipse path: closed, chord, sector, or open. With angles, omitted fields use chord.',
    ),
  label: PathLabelSchema.optional(),
}).describe(
  'Ellipse subpath. The next step starts at the center after a full ellipse or sector, at the arc start after a chord, or at the arc end when open.',
);

/** 校验以游标为中心的椭圆路径；局部椭圆弧必须同时给出起止角 */
export const EllipsePathStepSchema = EllipsePathStepBaseSchema.superRefine((step, ctx) =>
  refinePartialAngles(step, ctx, 'ellipsePath'),
);

/** 校验由相对两角确定的闭合轴对齐矩形与可选圆角 */
export const RectangleStepSchema = strictObject({
  type: literal('step'),
  kind: literal('rectangle'),
  from: TargetSchema,
  to: TargetSchema.describe('Opposite corner; either corner may come first.'),
  cornerRadius: NonNegativeNumberSchema.optional().describe(
    'Single corner radius applied to all four corners; omitted = sharp corners. Clamped to half the smaller side at compile time.',
  ),
}).describe('Draw an axis-aligned rectangle between from and to, independent of the cursor.');

/** 校验控制平滑曲线松弛程度的切线长度倍率 */
export const SmoothTensionSchema = PositiveNumberSchema.default(1).describe(
  'Tangent-length multiplier controlling curve slackness; defaults to 1.',
);

/** 校验经过当前游标与给定点列、编译为三次贝塞尔段的平滑曲线 */
export const SmoothStepSchema = strictObject({
  type: literal('step'),
  kind: literal('smooth'),
  points: array(TargetSchema)
    .min(1)
    .describe(
      'Through-points after the cursor, in order. The cursor is the implicit first knot and ends at the last point.',
    ),
  tension: SmoothTensionSchema.unwrap().optional().describe(SmoothTensionSchema.description!),
  label: PathLabelSchema.optional().describe(
    'Edge label attached to the generated curve; positioned along the produced cubic commands by Bezier parameter (same as curve / cubic step labels).',
  ),
}).describe('Smooth action: a curve passing through the cursor and the given points, compiled to cubic Beziers.');

/** 校验按 kind 区分的单个路径动作 */
export const StepSchema = discriminatedUnion('kind', [
  MoveStepSchema,
  LineStepSchema,
  AxisLineStepSchema,
  FoldStepSchema,
  CycleStepSchema,
  CurveStepSchema,
  CubicStepSchema,
  BendStepSchema,
  ArcStepSchema,
  CirclePathStepBaseSchema,
  EllipsePathStepBaseSchema,
  RectangleStepSchema,
  SmoothStepSchema,
]).superRefine((step, ctx) => {
  if (step.kind === 'circlePath') {
    refinePartialAngles(step, ctx, 'circlePath');
    return;
  }

  if (step.kind === 'ellipsePath') {
    refinePartialAngles(step, ctx, 'ellipsePath');
  }
});

/**
 * 复用内置路径步骤结构与校验约束，仅替换位置、控制点与单轴目标槽位
 * @description 常用于数据绑定等上层路径模板；返回不含节点 `type` 字段的步骤联合 schema
 * @template TTarget 普通路径目标槽位的 schema 类型
 * @template TControl 贝塞尔控制点槽位的 schema 类型
 * @template TAxisTarget 单轴直线目标槽位的 schema 类型
 * @param target 替换 `to`、`from`、`center` 等普通目标位置的 schema
 * @param control 替换贝塞尔曲线 `control`、`control1`、`control2` 的 schema
 * @param axisTarget 替换 `axisLine` 步骤 `to` 字段的 schema
 * @returns 替换位置槽位后的路径步骤联合 schema
 */
export const createPathStepSchema = <TTarget extends ZodType, TControl extends ZodType, TAxisTarget extends ZodType>(
  target: TTarget,
  control: TControl,
  axisTarget: TAxisTarget,
) =>
  discriminatedUnion('kind', [
    MoveStepSchema.omit({ type: true }).extend({ to: target }),
    LineStepSchema.omit({ type: true }).extend({ to: target }),
    AxisLineStepSchema.omit({ type: true }).extend({ to: axisTarget }),
    discriminatedUnion('via', [
      TwoLegFoldStepSchema.omit({ type: true }).extend({ to: target }),
      ThreeLegFoldStepSchema.omit({ type: true }).extend({ to: target }),
    ]),
    CycleStepSchema.omit({ type: true }),
    CurveStepSchema.omit({ type: true }).extend({ to: target, control }),
    CubicStepSchema.omit({ type: true }).extend({ to: target, control1: control, control2: control }),
    BendStepSchema.omit({ type: true }).extend({ to: target }),
    ArcStepSchema.omit({ type: true }).extend({ center: target.optional() }),
    CirclePathStepBaseSchema.omit({ type: true }).superRefine((step, context) =>
      refinePartialAngles(step, context, 'circlePath'),
    ),
    EllipsePathStepBaseSchema.omit({ type: true }).superRefine((step, context) =>
      refinePartialAngles(step, context, 'ellipsePath'),
    ),
    RectangleStepSchema.omit({ type: true }).extend({ from: target, to: target }),
    SmoothStepSchema.omit({ type: true }).extend({ points: array(target).min(1) }),
  ]);

/** 路径步骤附属标签的 IR 类型 */
export type IRStepLabel = IRPathLabel;

/** 椭圆半轴半径对象，供 `arc` 与 `ellipsePath` 步骤复用 */
export type IRStepAnisotropicRadius = ZodInfer<typeof StepAnisotropicRadiusSchema>;

/** 路径步骤半径：数值表示正圆，对象表示椭圆 */
export type IRStepRadius = ZodInfer<typeof StepRadiusSchema>;

/** 贝塞尔曲线控制点坐标类型 */
export type IRControlPoint = ZodInfer<typeof PositionSchema>;

/** 移动游标步骤：移动当前位置但不绘制 */
export type IRMoveStep = ZodInfer<typeof MoveStepSchema>;

/** 直线步骤：从当前游标绘制直线到目标点 */
export type IRLineStep = ZodInfer<typeof LineStepSchema>;

/** 单轴直线目标：笛卡尔坐标或节点目标 */
export type IRAxisLineTarget = ZodInfer<typeof AxisLineTargetSchema>;

/** 单轴直线步骤：将目标投影到当前局部坐标轴后绘制直线 */
export type IRAxisLineStep = ZodInfer<typeof AxisLineStepSchema>;

/** 正交折线步骤：由 `via` 指定两段或三段水平/垂直折线 */
export type IRFoldStep = ZodInfer<typeof FoldStepSchema>;

/** 二次贝塞尔曲线步骤（单个控制点） */
export type IRCurveStep = ZodInfer<typeof CurveStepSchema>;

/** 三次贝塞尔曲线步骤（两个控制点） */
export type IRCubicStep = ZodInfer<typeof CubicStepSchema>;

/** 弯曲曲线简写步骤：按方向与角度或出入射角生成三次贝塞尔曲线 */
export type IRBendStep = ZodInfer<typeof BendStepSchema>;

/** 圆弧或椭圆弧步骤：按起止角度与半径从当前游标出发绘制弧段 */
export type IRArcStep = ZodInfer<typeof ArcStepSchema>;

/** 圆形路径步骤：以游标为圆心绘制整圆或局部圆弧 */
export type IRCirclePathStep = ZodInfer<typeof CirclePathStepSchema>;

/** 椭圆路径步骤：以游标为中心绘制整椭圆或局部椭圆弧 */
export type IREllipsePathStep = ZodInfer<typeof EllipsePathStepSchema>;

/** 路径中的单个绘制或游标移动步骤 */
export type IRStep = ZodInfer<typeof StepSchema>;
