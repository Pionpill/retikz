import type { ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Table 稳定错误码枚举 */
export const RetikzTableErrorCode = {
  /** 未归入细分错误码的通用 Table 错误 */
  Default: 'TABLE_ERROR',
  /** Table 布局事务阶段执行失败 */
  TransactionStageFailed: 'TABLE_TRANSACTION_STAGE_FAILED',
} as const;

/** Table 稳定错误码 */
export type RetikzTableErrorCode = ValueOf<typeof RetikzTableErrorCode>;

/** Table 运行时错误的结构化构造参数 */
export type RetikzTableErrorOptions = Readonly<{
  /** 稳定错误码 */
  code: RetikzTableErrorCode;
  /** 面向调用方的错误消息；省略时回退为 `code` */
  message?: string;
  /** 失败上下文的结构化详情；省略时为空对象 */
  details?: Readonly<Record<string, unknown>>;
  /** 导致当前错误的原始异常或值 */
  cause?: unknown;
}>;

type RetikzTableErrorCauseOptions = Readonly<Pick<RetikzTableErrorOptions, 'cause'>>;

const EMPTY_DETAILS = Object.freeze({});

/** Table 统一的结构化运行时错误 */
export class RetikzTableError extends RetikzError<RetikzTableErrorCode> {
  /**
   * 使用默认错误码创建 Table 错误
   *
   * @param message 面向调用方的错误消息
   * @param options 可选的原始异常原因配置
   */
  constructor(message: string, options?: RetikzTableErrorCauseOptions);
  /**
   * 使用结构化参数创建 Table 错误
   *
   * @param options 包含错误码与可选消息、详情和原始原因的参数对象
   */
  constructor(options: RetikzTableErrorOptions);
  constructor(optionsOrMessage: RetikzTableErrorOptions | string, causeOptions: RetikzTableErrorCauseOptions = {}) {
    const options: RetikzTableErrorOptions =
      typeof optionsOrMessage === 'string'
        ? {
            code: RetikzTableErrorCode.Default,
            message: optionsOrMessage,
            details: { message: optionsOrMessage },
            ...causeOptions,
          }
        : optionsOrMessage;
    super({
      code: options.code,
      message: options.message ?? options.code,
      details: options.details ?? EMPTY_DETAILS,
      cause: options.cause,
    });
  }
}
