import type { WithRequiredProperties } from '@retikz/foundation';

/** 收窄含可选 overall 缓存字段的阶段产物，避免缓存命中时浅拷贝 */
export const hasPreparedOverall = <TPrepared extends { overall?: unknown }>(
  prepared: TPrepared | undefined,
): prepared is WithRequiredProperties<TPrepared, 'overall'> => prepared?.overall !== undefined;
