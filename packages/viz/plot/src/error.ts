import type { ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Plot 包稳定错误码 */
export const RetikzPlotErrorCode = {
  /** 未被更精确分类覆盖的 Plot 错误 */
  Default: 'PLOT_ERROR',
} as const;

/** Plot 包稳定错误码取值 */
export type RetikzPlotErrorCode = ValueOf<typeof RetikzPlotErrorCode>;

/** Plot 包运行时错误的可选构造参数 */
type RetikzPlotErrorOptions = Readonly<{
  /** 导致当前错误的原始异常或值 */
  cause?: unknown;
}>;

/** Plot 包未细分领域错误的统一结构化错误 */
export class RetikzPlotError extends RetikzError<RetikzPlotErrorCode, Readonly<{ message: string }>> {
  /**
   * 创建保留原始消息与原因的 Plot 错误
   * @param message 错误消息
   * @param options 可选构造参数，可传入原始异常 `cause`
   */
  constructor(message: string, options?: RetikzPlotErrorOptions) {
    super({
      code: RetikzPlotErrorCode.Default,
      message,
      details: { message },
      cause: options?.cause,
    });
  }
}
