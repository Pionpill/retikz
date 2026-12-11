import {
  JsonValueSchema,
  NonBlankStringSchema,
  NonNegativeNumberSchema,
  NormalizedFractionSchema,
  PositiveNumberSchema,
} from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { array, literal, looseObject, number, strictObject, union } from 'zod';
import type { infer as ZodInfer } from 'zod';

/** 内置位置调整类型 */
export const BuiltinPlotPositionAdjustment = {
  /** 在 position scale 输出空间内执行确定性抖动 */
  Jitter: 'jitter',
} as const;

/** 内置位置调整类型值 */
export type BuiltinPlotPositionAdjustment = ValueOf<typeof BuiltinPlotPositionAdjustment>;

/** 内置位置调整判别集合 */
export const BUILTIN_POSITION_ADJUSTMENT_KINDS: ReadonlySet<string> = new Set(
  Object.values(BuiltinPlotPositionAdjustment),
);

/** 离散刻度间距比例形式的 jitter 总宽 */
export const JitterRatioSpanSchema = strictObject({
  kind: literal('ratio'),
  value: NormalizedFractionSchema.describe('Fraction of the resolved discrete position scale step'),
}).describe('Jitter span expressed as a 0..1 fraction of the resolved discrete scale step');

/** jitter 总散布宽度：role 输出单位数值或离散 step 比例 */
export const JitterSpanSchema = union([NonNegativeNumberSchema, JitterRatioSpanSchema]).describe(
  'Total jitter span in mapped-role units or as a 0..1 ratio of discrete scale step',
);

const UniformRandomDistributionSchema = strictObject({
  kind: literal('uniform'),
}).describe('Uniform jitter distribution over the normalized -1..1 support');

const NormalRandomDistributionSchema = strictObject({
  kind: literal('normal'),
  sigma: PositiveNumberSchema.optional().describe(
    'Standard deviation relative to half of the jitter span; default 0.5',
  ),
}).describe('Zero-mean normal jitter distribution truncated to the normalized -1..1 support');

/** jitter 使用的内置随机分布契约 */
export const PlotRandomDistributionSchema = union([
  UniformRandomDistributionSchema,
  NormalRandomDistributionSchema,
]).describe('Built-in random distribution used to sample a bounded jitter offset');

/** 内置 role-space jitter operation */
export const JitterPositionAdjustmentSchema = strictObject({
  kind: literal(BuiltinPlotPositionAdjustment.Jitter),
  role: NonBlankStringSchema.optional().describe(
    'Coordinate role to jitter; omit only when exactly one discrete role can be selected',
  ),
  span: JitterSpanSchema.optional().describe('Total jitter span; default is ratio 0.3'),
  distribution: PlotRandomDistributionSchema.optional().describe('Random distribution; default is uniform'),
  seed: number().optional().describe('Deterministic random seed; default 0'),
}).describe('Role-space deterministic jitter applied after position scale mapping and before coordinate projection');

/** 自定义 JSON-safe position adjustment operation */
const CustomPositionAdjustmentObjectSchema = looseObject({
  kind: NonBlankStringSchema.refine(kind => !BUILTIN_POSITION_ADJUSTMENT_KINDS.has(kind), {
    message: 'custom position adjustment kind must not collide with a built-in kind',
  }).describe('Custom adjustment discriminator resolved through PlotsLoweringOptions.definitions.positionAdjustments'),
});

/** 校验由运行时能力定义进一步解析的自定义位置调整操作 */
export const CustomPositionAdjustmentSchema = CustomPositionAdjustmentObjectSchema.catchall(JsonValueSchema).describe(
  'Custom JSON-safe position adjustment operation validated by a runtime definition',
);

/** 内置与自定义 position adjustment operation */
export const PositionAdjustmentOperationSchema = union([
  JitterPositionAdjustmentSchema,
  CustomPositionAdjustmentSchema,
]).describe('Position adjustment operation resolved by the shared runtime registry');

/** Mark 的有序 placement 配置 */
export const MarkPlacementSchema = strictObject({
  adjustments: array(PositionAdjustmentOperationSchema)
    .min(1)
    .describe('Ordered position adjustments; role-space operations run before screen-space operations'),
}).describe('Mark placement configuration between position encoding and mark geometry');

/** 离散 step 比例 jitter 总宽 */
export type IRPlotJitterRatioSpan = ZodInfer<typeof JitterRatioSpanSchema>;

/** jitter 总宽 */
export type IRPlotJitterSpan = ZodInfer<typeof JitterSpanSchema>;

/** jitter 使用的内置随机分布 */
export type IRPlotRandomDistribution = ZodInfer<typeof PlotRandomDistributionSchema>;

/** 内置 jitter operation */
export type IRPlotJitterPositionAdjustment = ZodInfer<typeof JitterPositionAdjustmentSchema>;

/** 自定义 position adjustment operation */
export type IRPlotCustomPositionAdjustment = ZodInfer<typeof CustomPositionAdjustmentSchema>;

/** 内置或自定义 position adjustment operation */
export type IRPlotPositionAdjustmentOperation = ZodInfer<typeof PositionAdjustmentOperationSchema>;

/** Mark placement 配置 */
export type IRPlotMarkPlacement = ZodInfer<typeof MarkPlacementSchema>;
