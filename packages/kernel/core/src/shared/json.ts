import { cloneAndFreezeJson as cloneAndFreezeFoundationJson } from '@retikz/foundation';

import { RetikzCoreError, RetikzCoreErrorCode } from '../error';

/**
 * 校验 JSON 安全的普通数据，并创建脱离原输入的深冻结副本
 * @template T 输入值的静态类型
 * @param value 待校验并复制的 JSON 数据
 * @param path 错误消息中用于定位根值的路径，默认 `'value'`
 * @returns 与输入结构相同、不共享可变容器的深冻结副本
 * @throws 数据包含非 JSON 标量、非普通容器或循环引用时抛出 `RetikzCoreError`
 */
export const cloneAndFreezeJson = <T>(value: T, path = 'value'): T => {
  try {
    return cloneAndFreezeFoundationJson(value, path);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    throw new RetikzCoreError(RetikzCoreErrorCode.Json, message, { cause });
  }
};
