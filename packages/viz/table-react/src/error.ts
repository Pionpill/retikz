import type { ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Table React 稳定错误码枚举 */
export const RetikzTableReactErrorCode = {
  /** 未归入细分错误码的通用 Table React 错误 */
  Default: 'TABLE_REACT_ERROR',
} as const;

/** Table React 稳定错误码 */
export type RetikzTableReactErrorCode = ValueOf<typeof RetikzTableReactErrorCode>;

/** Table React 运行时错误的可选构造参数 */
type RetikzTableReactErrorOptions = Readonly<{
  /** 导致当前错误的原始异常或值 */
  cause?: unknown;
}>;

/** Table React 统一的结构化运行时错误 */
export class RetikzTableReactError extends RetikzError<RetikzTableReactErrorCode, Readonly<{ message: string }>> {
  /**
   * 创建 Table React 错误实例
   *
   * @param message 面向调用方的错误消息
   * @param options 可选的原始异常原因配置
   */
  constructor(message: string, options?: RetikzTableReactErrorOptions) {
    super({
      code: RetikzTableReactErrorCode.Default,
      message,
      details: { message },
      cause: options?.cause,
    });
  }
}
