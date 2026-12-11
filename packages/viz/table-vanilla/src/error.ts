import type { ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Table Vanilla 稳定错误码枚举 */
export const RetikzTableVanillaErrorCode = {
  /** 未归入细分错误码的通用 Table Vanilla 错误 */
  Default: 'TABLE_VANILLA_ERROR',
} as const;

/** Table Vanilla 稳定错误码 */
export type RetikzTableVanillaErrorCode = ValueOf<typeof RetikzTableVanillaErrorCode>;

/** Table Vanilla 运行时错误的可选构造参数 */
type RetikzTableVanillaErrorOptions = Readonly<{
  /** 导致当前错误的原始异常或值 */
  cause?: unknown;
}>;

/** Table Vanilla 统一的结构化运行时错误 */
export class RetikzTableVanillaError extends RetikzError<RetikzTableVanillaErrorCode, Readonly<{ message: string }>> {
  /**
   * 创建 Table Vanilla 错误实例
   *
   * @param message 面向调用方的错误消息
   * @param options 可选的原始异常原因配置
   */
  constructor(message: string, options?: RetikzTableVanillaErrorOptions) {
    super({
      code: RetikzTableVanillaErrorCode.Default,
      message,
      details: { message },
      cause: options?.cause,
    });
  }
}
