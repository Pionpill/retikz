import type { JsonObject } from '@retikz/foundation';

import { RetikzChartError, RetikzChartErrorCode } from '../../../error';

/**
 * 创建携带精确编码路径的输入校验错误
 * @param message 错误描述信息
 * @param path 出错字段在 Chart Source 中的路径
 * @param cause 可选的原始异常
 * @returns `CHART_RESOLVE_INPUT_INVALID` 错误实例
 */
export const invalidEncoding = (
  message: string,
  path: ReadonlyArray<string | number>,
  cause?: unknown,
): RetikzChartError =>
  new RetikzChartError({
    code: RetikzChartErrorCode.ResolveInputInvalid,
    message,
    details: { path },
    ...(cause === undefined ? {} : { cause }),
  });

/**
 * 返回指定配方编码槽位在 Chart Source 中的路径
 * @param slot 编码槽位名称
 * @returns 路径元组 `['recipe', 'encodings', slot]`
 */
export const mappingPathOf = (slot: string): ReadonlyArray<string | number> => ['recipe', 'encodings', slot];

/**
 * 将未知 JSON 值收窄为非数组普通对象
 * @param value 待检查的值
 * @returns 普通对象时返回对应 `JsonObject`，否则返回 `undefined`
 */
export const objectValueOf = (value: unknown): JsonObject | undefined => {
  if (value === null || Array.isArray(value) || typeof value !== 'object') return undefined;
  return value as JsonObject;
};

/**
 * 递归提取直接字段简写、对象或数组中的全部源字段名
 * @param value 编码槽位的取值
 * @returns 提取到的字段名列表
 */
export const directFieldsOf = (value: unknown): ReadonlyArray<string> => {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(item => directFieldsOf(item));

  const object = objectValueOf(value);

  return object !== undefined && typeof object.field === 'string' ? [object.field] : [];
};

/**
 * 判定精确字段映射的执行类别
 * @param value 编码槽位的取值
 * @returns 识别为直接绑定返回 `'direct'`，聚合映射返回 `'aggregate'`，否则返回 `undefined`
 */
export const mappingKindOf = (value: unknown): 'direct' | 'aggregate' | undefined => {
  if (typeof value === 'string') return 'direct';

  const object = objectValueOf(value);
  if (object === undefined) return undefined;
  if (Object.hasOwn(object, 'aggregate')) return 'aggregate';
  if (Object.hasOwn(object, 'field')) return 'direct';

  return undefined;
};

/**
 * 读取字段映射对象上的 `scale` 绑定子对象
 * @param value 编码槽位的取值
 * @returns 存在对象形式的 `scale` 时返回该对象，否则返回 `undefined`
 */
export const mappingScaleOf = (value: unknown): JsonObject | undefined => {
  const mapping = objectValueOf(value);
  return mapping === undefined ? undefined : objectValueOf(mapping.scale);
};
