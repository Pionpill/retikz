import type { JsonObject } from '@retikz/foundation';
import type { infer as ZodInfer } from 'zod';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../errors';
import type { RibbonPathSchema as CompleteRibbonPathSchema } from './path-schema';
import type { RibbonWidthProfileDefinition } from './profile-types';
import type { RibbonEndpointSchema, RibbonPathOptionsSchema, RibbonSamplingSchema, RibbonWidthSchema } from './schema';

/** 经 `RibbonPathSchema` 校验并补齐默认值后的完整流带路径类型，供编译阶段使用 */
export type CanonicalRibbonPath = ZodInfer<typeof CompleteRibbonPathSchema>;

/** 经 `RibbonEndpointSchema` 校验并补齐默认值后的流带端点配置类型 */
export type CanonicalRibbonEndpoint = ZodInfer<typeof RibbonEndpointSchema>;

/** 经 `RibbonWidthSchema` 校验并补齐默认值后的流带宽度规则类型 */
export type CanonicalRibbonWidth = ZodInfer<typeof RibbonWidthSchema>;

/** 经 `RibbonSamplingSchema` 校验并补齐默认值后的流带采样策略类型 */
export type CanonicalRibbonSampling = ZodInfer<typeof RibbonSamplingSchema>;

/** 经 `RibbonPathOptionsSchema` 校验并补齐默认值后的流带选项类型，按 `mode` 区分中心线与边界两种分支 */
export type CanonicalRibbonOptions = ZodInfer<typeof RibbonPathOptionsSchema>;

/** 编译期对流带宽度规则的解析结果，在 `profile` 模式下附带匹配到的宽度函数定义与校验后的参数 */
export type RibbonWidthResolution = Readonly<{
  /** 经 schema 解析后的流带宽度规则 */
  width: CanonicalRibbonWidth;
  /** 当宽度规则为 `profile` 模式时匹配到的宽度函数定义，其余宽度模式不提供 */
  definition?: RibbonWidthProfileDefinition;
  /** 当宽度规则为 `profile` 模式时经定义 `paramsSchema` 或 JSON 对象校验后的参数，其余宽度模式不提供 */
  params?: JsonObject;
}>;

/**
 * 规范化经 schema 解析后的流带选项
 * @description 当处于 `centerline` 模式且宽度规则为 `stops` 时，按控制点 `offset` 升序排列 `stops` 数组（返回新对象而不修改原数组）；其余模式和宽度规则原样返回
 * @param options 经 schema 校验并补齐默认值后的流带选项
 * @returns 规范化后的流带选项
 */
export const resolveRibbonOptions = (options: CanonicalRibbonOptions): CanonicalRibbonOptions => {
  if (options.mode === 'boundary' || options.width.kind !== 'stops') return options;

  return {
    ...options,
    width: { ...options.width, stops: [...options.width.stops].sort((a, b) => a.offset - b.offset) },
  };
};

/**
 * 解析流带宽度规则，在 `profile` 模式下从注册表查找对应宽度函数并校验参数
 * @description 非 `profile` 宽度规则直接返回 `{ width }`；`profile` 模式下若省略 `width.params`，则传入空对象 `{}` 进行参数校验
 * @param width 经 schema 解析后的流带宽度规则
 * @param profiles 以名称索引的宽度函数只读注册表
 * @param irPath 当前宽度规则在 IR 中的路径字符串，用于拼接错误定位信息
 * @returns 包含宽度规则以及可选宽度函数定义与解析参数的解析结果
 * @throws 当宽度函数名称未在 `profiles` 中注册，或 `width.params` 未通过对应 `paramsSchema` 校验时抛出 `RetikzExtensionError`（错误码 `ResolveInvalid`）
 */
export const resolveRibbonWidth = (
  width: CanonicalRibbonWidth,
  profiles: ReadonlyMap<string, RibbonWidthProfileDefinition>,
  irPath: string,
): RibbonWidthResolution => {
  if (width.kind !== 'profile') return { width };

  const definition = profiles.get(width.name);
  if (definition === undefined) {
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.ResolveInvalid,
      message: `Unknown Ribbon width profile '${width.name}' at ${irPath}.`,
      details: { name: width.name, path: irPath },
    });
  }

  const paramsPath = `${irPath}.params`;
  const rawParams = width.params ?? {};
  let params: JsonObject;

  try {
    params = definition.paramsSchema?.parse(rawParams) ?? rawParams;
  } catch (cause) {
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.ResolveInvalid,
      message: `Ribbon width profile '${width.name}' params are invalid at ${paramsPath}.`,
      details: { name: width.name, path: paramsPath },
      cause,
    });
  }

  return { width, definition, params };
};
