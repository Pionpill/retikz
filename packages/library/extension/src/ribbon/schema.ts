import type { IRPolarPosition, IRStep } from '@retikz/core';
import { BoundaryLabelSchema, PathLabelSchema, PolarPositionSchema, StepSchema, Vector2Schema } from '@retikz/core';
import {
  createOpenStringSchema,
  JsonObjectSchema,
  NonNegativeNumberSchema,
  NormalizedFractionSchema,
  PositiveNumberSchema,
} from '@retikz/foundation';
import type { Vector2 } from '@retikz/math';
import type { infer as ZodInfer, input as ZodInput, ZodType } from 'zod';
import { array, discriminatedUnion, enum as zodEnum, literal, number, strictObject, union } from 'zod';

import {
  RibbonAlignment,
  RibbonLabelPlacement,
  RibbonArcCapSweep,
  BuiltinRibbonCap,
  RibbonTaperInterpolation,
  RibbonWidthInterpolation,
  BuiltinRibbonWidthProfile,
} from './constants';

/** 仅允许向量或嵌套极坐标作为原点的极坐标方向表示 */
type RibbonPolarDirection = Omit<IRPolarPosition, 'origin'> & { origin?: Vector2 | RibbonPolarDirection };

/**
 * 流带端面截面轴向的作者输入类型
 * @description 支持三种写法：以度数表示的角度（`0` 指向 x 轴正方向）、非零二维方向向量 `[x, y]`，或不引用命名原点的极坐标对象
 */
export type IRRibbonDirection = number | Vector2 | RibbonPolarDirection;

/** 流带宽度函数名称校验 schema，允许内置名称（见 `BuiltinRibbonWidthProfile`）及任意自定义注册名称 */
export const RibbonWidthProfileNameSchema = createOpenStringSchema(BuiltinRibbonWidthProfile).describe(
  'Ribbon width profile name assembled from Extension profile definitions and provider contributions.',
);

/** 内置圆弧端帽（`arc`）的参数校验 schema，在端面局部坐标系中描述圆心、半径与扫掠范围 */
export const RibbonArcCapSchema = strictObject({
  /** 端面局部坐标系中的圆心 `[x, y]`，其中 `x` 沿外向 `outward`，`y` 沿截面轴 `sectionAxis` */
  center: Vector2Schema.describe('Circle center in the cap frame: outward x and section-axis y.'),
  /** 圆弧半径（正数，单位为 user units） */
  radius: PositiveNumberSchema.describe('Circle radius in user units.'),
  /**
   * 端面两接点之间的圆弧扫掠方式
   * @default 'short'
   */
  sweep: zodEnum(RibbonArcCapSweep).default('short').describe('Short or long circular sweep.'),
}).describe('Circular cap parameters in the endpoint frame.');

/** 流带端帽引用的校验 schema，通过注册名称与可选 JSON 参数引用内置或自定义端帽 */
export const RibbonCapSchema = strictObject({
  /** 已注册的端帽名称，可使用内置名称（见 `BuiltinRibbonCap`）或自定义注册名 */
  name: createOpenStringSchema(BuiltinRibbonCap).describe(
    'Registered cap name. A square cap extends half the local width beyond the endpoint; butt ends flush.',
  ),
  /** 传递给目标端帽参数 schema 的可选 JSON 参数对象 */
  params: JsonObjectSchema.optional().describe('JSON-safe cap parameters.'),
}).describe('Reference to a registered ribbon cap.');

/** 流带宽度控制点的校验 schema，约束中心线归一化位置 `offset` 与该处非负宽度 `value` */
export const RibbonWidthStopSchema = strictObject({
  /** 控制点沿中心线弧长的归一化位置，取值范围为 `[0, 1]` */
  offset: NormalizedFractionSchema.describe('Normalized position along the centerline.'),
  /** 控制点处的流带宽度（非负数，单位为 user units） */
  value: NonNegativeNumberSchema.describe('Ribbon width in user units at this stop.'),
}).describe('One stop in a sampled ribbon width curve.');

/** 多控制点宽度规则（`stops`）的校验 schema，要求至少两个控制点并可指定插值方式，编译期会按 `offset` 升序排列 */
export const StopsRibbonWidthSchema = strictObject({
  /** 多控制点宽度策略判别字段 */
  kind: literal('stops').describe('Discriminator for stop-based width rules.'),
  /** 至少包含两个宽度控制点的数组，编译前按 `offset` 升序排列 */
  stops: array(RibbonWidthStopSchema)
    .min(2)
    .describe('Width stops; compile sorts them by offset before interpolation.'),
  /**
   * 相邻宽度控制点之间的插值方式
   * @default 'linear'
   */
  interpolation: zodEnum(RibbonWidthInterpolation).default('linear').describe('Curve between adjacent widths.'),
}).describe('Width stops alone produce a continuous linear ramp. For a staircase, set interpolation to step.');

/** 宽度函数引用规则（`profile`）的校验 schema，校验已注册宽度函数名称及可选 JSON 参数 */
export const ProfileRibbonWidthSchema = strictObject({
  /** 宽度函数策略判别字段 */
  kind: literal('profile').describe('Discriminator for registered width profiles.'),
  /** 已注册的宽度函数名称 */
  name: RibbonWidthProfileNameSchema,
  /** 传递给目标宽度函数参数 schema 的可选 JSON 参数对象 */
  params: JsonObjectSchema.optional().describe('JSON-safe profile parameters.'),
}).describe('A registered width profile reference.');

/** 固定宽度规则（`fixed`）的校验 schema，使整条流带沿中心线保持恒定非负宽度 */
export const FixedRibbonWidthSchema = strictObject({
  /** 固定宽度策略判别字段 */
  kind: literal('fixed').describe('Fixed width discriminator.'),
  /** 整条流带恒定采用的宽度（非负数，单位为 user units） */
  value: NonNegativeNumberSchema.describe('Constant ribbon width.'),
});

/** 首尾渐变宽度规则（`taper`）的校验 schema，沿中心线弧长在起点与终点宽度之间插值过渡 */
export const TaperRibbonWidthSchema = strictObject({
  /** 首尾渐变宽度策略判别字段 */
  kind: literal('taper').describe('Endpoint taper discriminator.'),
  /** 中心线起点处的流带宽度（非负数，单位为 user units） */
  start: NonNegativeNumberSchema.describe('Width at the centerline start.'),
  /** 中心线终点处的流带宽度（非负数，单位为 user units） */
  end: NonNegativeNumberSchema.describe('Width at the centerline end.'),
  /**
   * 沿中心线弧长在起止宽度之间的插值方式
   * @default 'linear'
   */
  interpolation: zodEnum(RibbonTaperInterpolation).default('linear').describe('Width interpolation along arc length.'),
});

/** 流带宽度规则的判别联合 schema，按 `kind` 区分 `fixed`、`taper`、`stops` 与 `profile` 四种互斥策略 */
export const RibbonWidthSchema = discriminatedUnion('kind', [
  FixedRibbonWidthSchema,
  TaperRibbonWidthSchema,
  StopsRibbonWidthSchema,
  ProfileRibbonWidthSchema,
]);

/**
 * 流带端面截面轴向的校验 schema
 * @description 接受角度数值（单位为度，`0` 指向 x 轴正方向）、非零二维方向向量 `[x, y]` 或不引用命名原点的极坐标对象
 */
export const RibbonDirectionSchema = union([
  number().describe('Direction angle in degrees, where 0 points to the positive x axis.'),
  Vector2Schema.refine(([x, y]) => x !== 0 || y !== 0, {
    message: 'Ribbon direction vector must not be zero length.',
  }).describe(
    'Direction vector [x, y]; Position tuples share the same shape and are treated as vectors from the origin.',
  ),
  PolarPositionSchema.superRefine((position, context) => {
    let origin = position.origin;
    const path: Array<string> = ['origin'];
    while (origin !== undefined && typeof origin !== 'string' && 'origin' in origin) {
      origin = origin.origin;
      path.push('origin');
    }
    if (typeof origin === 'string')
      context.addIssue({ code: 'custom', path, message: 'Ribbon direction cannot use a named origin.' });
  }).describe('PolarPosition sugar converted to a vector before normalization.'),
]).describe('Endpoint section axis as an angle, Vector2/Position tuple, or PolarPosition sugar.') as ZodType<
  IRRibbonDirection,
  IRRibbonDirection
>;

/** 流带起点或终点端面配置的校验 schema，包含端帽边界标签、截面轴向与端帽样式 */
export const RibbonEndpointSchema = strictObject({
  /** 附着在最终端帽边界上的可选边界标签 */
  label: BoundaryLabelSchema.optional().describe('Label attached to the final endpoint cap boundary.'),
  /**
   * 端面截面轴向；取 `'auto'` 时自动沿中心线法向，不改变中心线切线方向
   * @default 'auto'
   */
  direction: union([literal('auto'), RibbonDirectionSchema])
    .default('auto')
    .describe('Endpoint section axis; auto follows the centerline normal. Does not change the centerline tangent.'),
  /**
   * 该端点采用的端帽样式引用
   * @default { name: 'butt' }
   */
  cap: RibbonCapSchema.default({ name: 'butt' }).describe(
    'Cap style used at this endpoint of the emitted ribbon polygon.',
  ),
}).describe('Endpoint-local ribbon properties such as section direction and cap.');

/** 固定数量采样策略（`fixed`）的校验 schema，将横截面基础采样数限定在 2 到 512 的整数范围内 */
export const RibbonFixedSamplingSchema = strictObject({
  /** 固定采样策略判别字段 */
  kind: literal('fixed').describe('Use a fixed number of cross-section samples.'),
  /** 用于逼近流带轮廓的横截面采样数量（`2` 到 `512` 之间的整数） */
  samples: number()
    .int()
    .min(2)
    .max(512)
    .describe('Number of cross-section samples used to approximate the ribbon polygon.'),
}).describe('Fixed ribbon sampling strategy.');

/** 长度自适应采样策略（`adaptive`）的校验 schema，按中心线弧长与目标段长估算基础采样数并限制上限 */
export const RibbonAdaptiveSamplingSchema = strictObject({
  /** 自适应采样策略判别字段 */
  kind: literal('adaptive').describe('Choose a sample count from path length and tolerance.'),
  /** 近似目标分段长度（正数，单位为 user units） */
  tolerance: PositiveNumberSchema.describe('Approximate target segment length in user units.'),
  /**
   * 自适应估算生成的最大采样数量上限（`2` 到 `512` 之间的整数）
   * @default 512
   */
  maxSamples: number().int().min(2).max(512).default(512).describe('Optional upper bound for generated samples.'),
}).describe('Length-aware adaptive ribbon sampling strategy.');

/** 流带基础采样策略的判别联合 schema，按 `kind` 区分固定采样与自适应采样；控制点等几何特征点会额外保留 */
export const RibbonSamplingSchema = discriminatedUnion('kind', [
  RibbonFixedSamplingSchema,
  RibbonAdaptiveSamplingSchema,
]).describe(
  'Ribbon boundary sampling strategy; additional feature points are preserved independently of the base sample count.',
);

/** 流带中心线标签的校验 schema，基于路径标签移除中断与间隙选项，并增加带内/带外放置位置 `placement` */
export const RibbonLabelSchema = PathLabelSchema.omit({ interrupt: true, gap: true }).extend({
  /** 标签相对于流带轮廓的放置位置；省略时按 `'outside'` 处理，设为 `'inside'` 且未指定 `side` 时默认居中 */
  placement: zodEnum(RibbonLabelPlacement)
    .optional()
    .describe(
      'Place the label inside or outside the ribbon. Omitted values use outside; inside defaults side to center.',
    ),
});

/** 中心线模式（`centerline`）流带选项的校验 schema，根据中心线与宽度、对齐、采样和端面规则生成流带轮廓 */
export const CenterlineRibbonPathOptionsSchema = strictObject({
  /** 沿流带中心线放置的单个或多个标签；端帽标签需配置在 `start.label` 或 `end.label` 中 */
  label: union([RibbonLabelSchema, array(RibbonLabelSchema).min(1)])
    .optional()
    .describe(
      'Labels along the ribbon itself, not individual path steps. Use inside placement for text within the band; cap labels belong to the start or end section.',
    ),
  /**
   * 构造模式标识，固定为 `'centerline'`
   * @default 'centerline'
   */
  mode: literal('centerline').optional().default('centerline').describe('Build an outline from an open centerline.'),
  /** 必填的流带宽度策略 */
  width: RibbonWidthSchema.describe('Required discriminated width strategy.'),
  /**
   * 起点截面与端帽配置，省略时使用 `RibbonEndpointSchema` 默认值
   * @default {}
   */
  start: RibbonEndpointSchema.prefault({}).describe('Start section and cap.'),
  /**
   * 终点截面与端帽配置，省略时使用 `RibbonEndpointSchema` 默认值
   * @default {}
   */
  end: RibbonEndpointSchema.prefault({}).describe('End section and cap.'),
  /**
   * 中心线基础采样策略，几何特征点会单独保留
   * @default { kind: 'fixed', samples: 64 }
   */
  sampling: RibbonSamplingSchema.default({ kind: 'fixed', samples: 64 }).describe(
    'Base sampling strategy; feature points are preserved separately.',
  ),
  /**
   * 流带宽度相对于中心线行进方向的横向对齐方式
   * @default 'center'
   */
  align: zodEnum(RibbonAlignment).default('center').describe('Width distribution relative to the centerline.'),
});

/** 复用 Core 的 `StepSchema` 校验，并将静态输入输出类型收窄为公开 JSON 步骤类型 `IRStep` */
const RibbonBoundaryStepSchema = StepSchema as ZodType<IRStep, IRStep>;

/** 边界模式（`boundary`）流带选项的校验 schema，直接采用作者提供的上下两条开放边界步骤闭合形成流带 */
export const BoundaryRibbonPathOptionsSchema = strictObject({
  /** 构造模式标识，固定为 `'boundary'` */
  mode: literal('boundary').describe('Preserve authored upper and lower curves.'),
  /** 开放上边界的路径步骤列表（至少两个步骤） */
  upper: array(RibbonBoundaryStepSchema).min(2).describe('Open upper boundary steps.'),
  /** 开放下边界的路径步骤列表（至少两个步骤） */
  lower: array(RibbonBoundaryStepSchema).min(2).describe('Open lower boundary steps.'),
});

/** 流带路径选项的判别联合 schema，按 `mode` 区分 `centerline` 与 `boundary` 两种构造模式 */
export const RibbonPathOptionsSchema = discriminatedUnion('mode', [
  CenterlineRibbonPathOptionsSchema,
  BoundaryRibbonPathOptionsSchema,
]);

/** 多控制点宽度规则中的单个宽度控制点，包含归一化位置 `offset` 与该处宽度 `value` */
export type IRRibbonWidthStop = ZodInfer<typeof RibbonWidthStopSchema>;

/** 固定宽度规则的作者输入类型，整条流带沿中心线保持恒定宽度 */
export type IRFixedRibbonWidth = ZodInput<typeof FixedRibbonWidthSchema>;

/** 首尾渐变宽度规则的作者输入类型，沿中心线从起点宽度过渡到终点宽度（支持线性与平滑插值） */
export type IRTaperRibbonWidth = ZodInput<typeof TaperRibbonWidthSchema>;

/** 多控制点宽度规则的作者输入类型，通过至少两个控制点与插值方式分段定义流带宽度 */
export type IRStopsRibbonWidth = ZodInput<typeof StopsRibbonWidthSchema>;

/** 宽度函数引用规则的作者输入类型，通过注册名称与可选 JSON 参数调用内置或自定义宽度函数 */
export type IRProfileRibbonWidth = ZodInput<typeof ProfileRibbonWidthSchema>;

/** 流带宽度规则的作者输入联合类型，支持 `fixed`、`taper`、`stops` 与 `profile` 四种互斥策略 */
export type IRRibbonWidth = ZodInput<typeof RibbonWidthSchema>;

/** 内置圆弧端帽（`arc`）的参数输入类型，指定端面局部圆心、半径与扫掠方式 */
export type IRRibbonArcCap = ZodInput<typeof RibbonArcCapSchema>;

/** 流带端帽引用的作者输入类型，通过注册名称与可选 JSON 参数指定内置或自定义端帽 */
export type IRRibbonCap = ZodInput<typeof RibbonCapSchema>;

/** 流带起点或终点的端面配置输入类型，包含端帽标签、截面轴向与端帽样式 */
export type IRRibbonEndpoint = ZodInput<typeof RibbonEndpointSchema>;

/** 流带中心线基础采样策略的作者输入联合类型，支持固定采样数或按长度自适应采样 */
export type IRRibbonSampling = ZodInput<typeof RibbonSamplingSchema>;

/** 流带路径 `kindOptions` 的作者输入联合类型，按 `mode` 区分中心线模式与显式上下边界模式 */
export type IRRibbonPathOptions = ZodInput<typeof RibbonPathOptionsSchema>;

/** 沿流带中心线放置的标签输入类型，支持放置于流带外部或内部 */
export type IRRibbonLabel = ZodInput<typeof RibbonLabelSchema>;
