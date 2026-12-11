import { Side } from '@retikz/core';
import type { JsonObject } from '@retikz/foundation';
import { PositiveNumberSchema } from '@retikz/foundation';
import type { ZodType, infer as ZodInfer } from 'zod';
import { boolean, literal, number, strictObject, union, enum as zodEnum } from 'zod';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../errors';

/** 无参数路径标记使用的严格空对象 Schema */
const EmptyMarkParamsSchema = strictObject({});

/** 校验圆内加号标记（`oplus`）的参数，支持通过 `filled` 控制是否填充圆形底色 */
export const OplusMarkParamsSchema = strictObject({
  filled: boolean().default(false).describe('Whether to fill the circular backdrop before stroking the cross.'),
}).describe('Parameters for the oplus path mark.');

/** 校验并补齐默认值后的圆内加号标记参数 */
export type OplusMarkParams = ZodInfer<typeof OplusMarkParamsSchema>;

/** 校验圆内叉号标记（`otimes`）的参数，支持通过 `filled` 控制是否填充圆形底色 */
export const OtimesMarkParamsSchema = strictObject({
  filled: boolean()
    .default(false)
    .describe('Whether to fill the circular backdrop before stroking the diagonal cross.'),
}).describe('Parameters for the otimes path mark.');

/** 校验并补齐默认值后的圆内叉号标记参数 */
export type OtimesMarkParams = ZodInfer<typeof OtimesMarkParamsSchema>;

/** 校验辐射米字星标记（`asterisk`）的参数，支持通过 `rays` 指定 6 条或 8 条射线 */
export const AsteriskMarkParamsSchema = strictObject({
  rays: union([literal(6), literal(8)])
    .default(6)
    .describe('Number of radiating rays (6 or 8).'),
}).describe('Parameters for the asterisk path mark.');

/** 校验并补齐默认值后的辐射米字星标记参数 */
export type AsteriskMarkParams = ZodInfer<typeof AsteriskMarkParamsSchema>;

/** 校验刻度线标记（`ticks`）的参数，支持配置刻度条数、相对路径法向的倾角及局部中心间距 */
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

/** 校验并补齐默认值后的刻度线标记参数 */
export type TicksMarkParams = ZodInfer<typeof TicksMarkParamsSchema>;

/** 校验多重折角标记（`chevrons`）的参数，支持配置折角数量与沿路径切向的中心间距 */
export const ChevronsMarkParamsSchema = strictObject({
  count: union([literal(1), literal(2), literal(3)])
    .default(2)
    .describe('Number of chevron strokes along the tangent direction (1, 2, or 3).'),
  spacing: PositiveNumberSchema.default(2.8).describe('Local center-to-center spacing between adjacent chevrons.'),
}).describe('Parameters for the chevrons path mark.');

/** 校验并补齐默认值后的多重折角标记参数 */
export type ChevronsMarkParams = ZodInfer<typeof ChevronsMarkParamsSchema>;

/** 校验半填充圆标记（`halfCircle`）的参数，支持通过 `side` 指定填充哪一侧半圆 */
export const HalfCircleMarkParamsSchema = strictObject({
  side: zodEnum([Side.Top, Side.Bottom, Side.Left, Side.Right])
    .default(Side.Left)
    .describe('Which half of the circle is filled.'),
}).describe('Parameters for the halfCircle path mark.');

/** 校验并补齐默认值后的半填充圆标记参数 */
export type HalfCircleMarkParams = ZodInfer<typeof HalfCircleMarkParamsSchema>;

/** 校验路径断口标记（`breakMark`）的参数，支持通过 `style` 选择波浪线或折线轮廓样式 */
export const BreakMarkParamsSchema = strictObject({
  style: zodEnum(['wave', 'zigzag']).default('wave').describe('Contour style of the paired break lines.'),
}).describe('Parameters for the breakMark path mark.');

/** 校验并补齐默认值后的路径断口标记参数 */
export type BreakMarkParams = ZodInfer<typeof BreakMarkParamsSchema>;

/**
 * 校验带参数路径标记的输入对象并补齐默认值
 *
 * @template TParams 校验通过后的参数对象类型
 * @param markName 当前路径标记名称，用于构造错误消息与诊断详情
 * @param schema 对应标记的 Zod 参数 Schema
 * @param params 调用方传入的原始 JSON 参数对象
 * @returns 校验通过并补齐默认字段后的参数对象
 * @throws {RetikzExtensionError} 参数不符合 Schema 约束时抛出 `AuthoringInvalid` 错误，并在消息与详情中附带标记名及出错路径
 */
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

/**
 * 校验无参数路径标记未收到多余参数键
 *
 * @param markName 当前路径标记名称，用于构造错误消息与诊断详情
 * @param params 调用方传入的原始 JSON 参数对象
 * @throws {RetikzExtensionError} 存在未声明参数键时抛出 `AuthoringInvalid` 错误
 */
export const assertEmptyMarkParams = (markName: string, params: JsonObject): void => {
  parseMarkParams(markName, EmptyMarkParamsSchema, params);
};
