import type { RetikzError } from './error';
import { RetikzFoundationError, RetikzFoundationErrorCode } from './error';

const NON_WHITESPACE_PATTERN = /\S/u;

/**
 * 断言字符串非空且包含非空白字符
 * @param value 待检查的字符串
 * @param label 错误消息中的字段名称
 * @param createOwnerError 校验失败时调用的自定义错误工厂；省略时抛出 `RetikzFoundationError`
 * @throws 校验失败时抛出 `createOwnerError` 返回的错误或 `RetikzFoundationError`
 */
export const assertNonEmptyString = (value: string, label: string, createOwnerError?: () => RetikzError): void => {
  if (!NON_WHITESPACE_PATTERN.test(value)) {
    if (createOwnerError !== undefined) throw createOwnerError();

    throw new RetikzFoundationError({
      code: RetikzFoundationErrorCode.NonEmptyStringRequired,
      message: `${label} must be a non-empty string.`,
      details: { label, value },
      cause: value,
    });
  }
};

/**
 * 断言数值为严格大于 0 的有限数
 * @param value 待检查的数值
 * @param label 错误消息中的字段名称
 * @param createOwnerError 校验失败时调用的自定义错误工厂；省略时抛出 `RetikzFoundationError`
 * @throws 校验失败时抛出 `createOwnerError` 返回的错误或 `RetikzFoundationError`
 */
export const assertPositiveNumber = (value: number, label: string, createOwnerError?: () => RetikzError): void => {
  if (!Number.isFinite(value) || value <= 0) {
    if (createOwnerError !== undefined) throw createOwnerError();

    throw new RetikzFoundationError({
      code: RetikzFoundationErrorCode.PositiveNumberRequired,
      message: `${label} must be a positive finite number.`,
      details: { label, value },
      cause: value,
    });
  }
};
