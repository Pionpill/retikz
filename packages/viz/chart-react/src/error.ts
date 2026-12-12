import type { ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Chart React 包稳定错误码 */
export const RetikzChartReactErrorCode = {
  /** 未被更精确分类覆盖的 Chart React 错误 */
  Default: 'CHART_REACT_ERROR',
} as const;

/** Chart React 包稳定错误码取值 */
export type RetikzChartReactErrorCode = ValueOf<typeof RetikzChartReactErrorCode>;

/** Chart React 包运行时错误的可选构造参数 */
type RetikzChartReactErrorOptions = Readonly<{
  /** 导致当前错误的原始异常或值 */
  cause?: unknown;
}>;

/** Chart React 包统一的结构化错误 */
export class RetikzChartReactError extends RetikzError<RetikzChartReactErrorCode, Readonly<{ message: string }>> {
  /**
   * 创建 Chart React 运行时错误
   * @param message 面向调用方的错误消息
   * @param options 可选的原始异常信息
   */
  constructor(message: string, options?: RetikzChartReactErrorOptions) {
    super({
      code: RetikzChartReactErrorCode.Default,
      message,
      details: { message },
      cause: options?.cause,
    });
  }
}
