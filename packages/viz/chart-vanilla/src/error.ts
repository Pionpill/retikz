import type { ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Chart Vanilla 包稳定错误码 */
export const RetikzChartVanillaErrorCode = {
  /** 未被更精确分类覆盖的 Chart Vanilla 错误 */
  Default: 'CHART_VANILLA_ERROR',
} as const;

/** Chart Vanilla 包稳定错误码取值 */
export type RetikzChartVanillaErrorCode = ValueOf<typeof RetikzChartVanillaErrorCode>;

/** Chart Vanilla 包运行时错误的可选构造参数 */
type RetikzChartVanillaErrorOptions = Readonly<{
  /** 导致当前错误的原始异常或值 */
  cause?: unknown;
}>;

/** Chart Vanilla 包统一的结构化错误 */
export class RetikzChartVanillaError extends RetikzError<RetikzChartVanillaErrorCode, Readonly<{ message: string }>> {
  /**
   * 创建 Chart Vanilla 运行时错误
   * @param message 面向调用方的错误消息
   * @param options 可选的原始异常信息
   */
  constructor(message: string, options?: RetikzChartVanillaErrorOptions) {
    super({
      code: RetikzChartVanillaErrorCode.Default,
      message,
      details: { message },
      cause: options?.cause,
    });
  }
}
