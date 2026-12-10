import { Side } from '@retikz/core';
import type { JsonObject } from '@retikz/foundation';
import { PositiveNumberSchema } from '@retikz/foundation';
import type { ZodType, infer as ZodInfer } from 'zod';
import { boolean, literal, number, strictObject, union, enum as zodEnum } from 'zod';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../errors';

/** 无参数标记使用的空严格参数 Schema */
const EmptyMarkParamsSchema = strictObject({});

/** Oplus 圆内加号标记参数 Schema */
export const OplusMarkParamsSchema = strictObject({
  filled: boolean().default(false).describe('Whether to fill the circular backdrop before stroking the cross.'),
}).describe('Parameters for the oplus path mark.');

/** Oplus 标记参数 */
export type OplusMarkParams = ZodInfer<typeof OplusMarkParamsSchema>;

/** Otimes 圆内叉号标记参数 Schema */
export const OtimesMarkParamsSchema = strictObject({
  filled: boolean()
    .default(false)
    .describe('Whether to fill the circular backdrop before stroking the diagonal cross.'),
}).describe('Parameters for the otimes path mark.');

/** Otimes 标记参数 */
export type OtimesMarkParams = ZodInfer<typeof OtimesMarkParamsSchema>;

/** Asterisk 米字星标记参数 Schema */
export const AsteriskMarkParamsSchema = strictObject({
  rays: union([literal(6), literal(8)])
    .default(6)
    .describe('Number of radiating rays (6 or 8).'),
}).describe('Parameters for the asterisk path mark.');

/** Asterisk 标记参数 */
export type AsteriskMarkParams = ZodInfer<typeof AsteriskMarkParamsSchema>;

/** Ticks 刻度线标记参数 Schema */
export const TicksMarkParamsSchema = strictObject({
  count: union([literal(1), literal(2), literal(3)])
    .default(1)
    .describe('Number of parallel tick lines (1, 2, or 3).'),
  angle: number()
    .min(-60)
    .max(60)
    .default(0)
    .describe('Tilt angle in degrees relative to the path normal (-60 to 60).'),
  spacing: PositiveNumberSchema.default(2.5).describe('Local center-to-center spacing between adjacent ticks.'),
}).describe('Parameters for the ticks path mark.');

/** Ticks 标记参数 */
export type TicksMarkParams = ZodInfer<typeof TicksMarkParamsSchema>;

/** Chevrons 多重折角标记参数 Schema */
export const ChevronsMarkParamsSchema = strictObject({
  count: union([literal(1), literal(2), literal(3)])
    .default(2)
    .describe('Number of chevron strokes along the tangent direction (1, 2, or 3).'),
  spacing: PositiveNumberSchema.default(2.8).describe('Local center-to-center spacing between adjacent chevrons.'),
}).describe('Parameters for the chevrons path mark.');

/** Chevrons 标记参数 */
export type ChevronsMarkParams = ZodInfer<typeof ChevronsMarkParamsSchema>;

/** HalfCircle 半填充圆标记参数 Schema */
export const HalfCircleMarkParamsSchema = strictObject({
  side: zodEnum([Side.Top, Side.Bottom, Side.Left, Side.Right])
    .default(Side.Left)
    .describe('Which half of the circle is filled.'),
}).describe('Parameters for the halfCircle path mark.');

/** HalfCircle 标记参数 */
export type HalfCircleMarkParams = ZodInfer<typeof HalfCircleMarkParamsSchema>;

/** BreakMark 断口标记参数 Schema */
export const BreakMarkParamsSchema = strictObject({
  style: zodEnum(['wave', 'zigzag']).default('wave').describe('Contour style of the paired break lines.'),
}).describe('Parameters for the breakMark path mark.');

/** BreakMark 标记参数 */
export type BreakMarkParams = ZodInfer<typeof BreakMarkParamsSchema>;

/** 校验带参 mark 的 params，失败时抛出包含 mark 名称与字段路径的结构化错误 */
export const parseMarkParams = <TParams>(markName: string, schema: ZodType<TParams>, params: JsonObject): TParams => {
  const result = schema.safeParse(params);
  if (result.success) return result.data;

  const issue = result.error.issues.at(0);
  const pathSuffix = issue !== undefined && issue.path.length > 0 ? `.${issue.path.join('.')}` : '';
  throw new RetikzExtensionError({
    code: RetikzExtensionErrorCode.AuthoringInvalid,
    message: `Invalid params for mark '${markName}'${pathSuffix}: ${issue?.message ?? 'schema validation failed'}.`,
    details: { mark: markName, path: issue?.path ?? [] },
  });
};

/** 校验无参 mark 不含多余 params 键 */
export const assertEmptyMarkParams = (markName: string, params: JsonObject): void => {
  parseMarkParams(markName, EmptyMarkParamsSchema, params);
};
