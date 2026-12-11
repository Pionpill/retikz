import type { JsonObject } from '@retikz/foundation';
import type { infer as ZodInfer } from 'zod';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../errors';
import type { RibbonPathSchema as CompleteRibbonPathSchema } from './path-schema';
import type { RibbonWidthProfileDefinition } from './profile-types';
import type { RibbonEndpointSchema, RibbonPathOptionsSchema, RibbonSamplingSchema, RibbonWidthSchema } from './schema';

/** 完整路径 schema 已物化的编译输入 */
export type CanonicalRibbonPath = ZodInfer<typeof CompleteRibbonPathSchema>;

/** 已物化端点默认值 */
export type CanonicalRibbonEndpoint = ZodInfer<typeof RibbonEndpointSchema>;

/** 已物化宽度默认值 */
export type CanonicalRibbonWidth = ZodInfer<typeof RibbonWidthSchema>;

/** 已物化采样默认值 */
export type CanonicalRibbonSampling = ZodInfer<typeof RibbonSamplingSchema>;

/** 按模式区分的编译消费形态 */
export type CanonicalRibbonOptions = ZodInfer<typeof RibbonPathOptionsSchema>;

/** Ribbon 宽度在 compile 阶段绑定的 profile 与参数 */
export type RibbonWidthResolution = Readonly<{
  /** 已确定模式的带宽声明 */
  width: CanonicalRibbonWidth;
  /** profile 模式匹配的宽度定义，其它模式省略 */
  definition?: RibbonWidthProfileDefinition;
  /** profile 参数经定义 schema 或 JSON 对象校验后的值，其它模式省略 */
  params?: JsonObject;
}>;

/** 对已解析的节点宽度排序，保留模式分支与 Schema 默认值 */
export const resolveRibbonOptions = (options: CanonicalRibbonOptions): CanonicalRibbonOptions => {
  if (options.mode === 'boundary' || options.width.kind !== 'stops') return options;

  return {
    ...options,
    width: { ...options.width, stops: [...options.width.stops].sort((a, b) => a.offset - b.offset) },
  };
};

/** 解析 Ribbon 宽度 profile 与参数 */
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
