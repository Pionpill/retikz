import type { ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** React 包稳定错误码 */
export const RetikzReactErrorCode = {
  /** 未被更精确分类覆盖的 React 错误 */
  Default: 'REACT_ERROR',
  /** 内核 React 声明或运行时错误 */
  Kernel: 'REACT_KERNEL_ERROR',
  /** 语法糖声明错误 */
  Sugar: 'REACT_SUGAR_ERROR',
} as const;

/** React 包稳定错误码取值 */
export type RetikzReactErrorCode = ValueOf<typeof RetikzReactErrorCode>;

/** React 包错误的结构化构造参数 */
type RetikzReactErrorOptions = Readonly<{
  /** 稳定错误码 */
  code: RetikzReactErrorCode;
  /** 面向调用方的原始错误消息 */
  message: string;
  /** 失败上下文的结构化详情 */
  details?: Readonly<Record<string, unknown>>;
  /** 导致当前失败的原始异常或值 */
  cause?: unknown;
}>;

type RetikzReactErrorCauseOptions = Readonly<Pick<RetikzReactErrorOptions, 'details' | 'cause'>>;

const EMPTY_DETAILS = Object.freeze({});

/** React 包统一抛出的结构化错误基类 */
export class RetikzReactError extends RetikzError<RetikzReactErrorCode, Readonly<Record<string, unknown>>> {
  /**
   * 使用默认错误码创建 React 错误
   * @param message 错误消息
   */
  constructor(message: string);
  /**
   * 使用结构化参数创建 React 错误
   * @param options 包含错误码、消息与上下文详情的构造参数
   */
  constructor(options: RetikzReactErrorOptions);
  /**
   * 使用显式错误码创建 React 错误
   * @param code 稳定错误码
   * @param message 错误消息
   * @param options 可选的上下文详情与原始异常
   */
  constructor(code: RetikzReactErrorCode, message: string, options?: RetikzReactErrorCauseOptions);
  constructor(
    optionsOrMessageOrCode: RetikzReactErrorOptions | string,
    message?: string,
    causeOptions: RetikzReactErrorCauseOptions = {},
  ) {
    const options: RetikzReactErrorOptions =
      typeof optionsOrMessageOrCode !== 'string'
        ? optionsOrMessageOrCode
        : message === undefined
          ? { code: RetikzReactErrorCode.Default, message: optionsOrMessageOrCode }
          : { code: optionsOrMessageOrCode as RetikzReactErrorCode, message, ...causeOptions };
    super({
      code: options.code,
      message: options.message,
      details: options.details ?? EMPTY_DETAILS,
      cause: options.cause,
    });
  }
}
