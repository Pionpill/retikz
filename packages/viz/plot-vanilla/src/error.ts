import type { ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Plot Vanilla 包稳定错误码 */
export const RetikzPlotVanillaErrorCode = {
  /** 未被更精确分类覆盖的 Plot Vanilla 错误 */
  Default: 'PLOT_VANILLA_ERROR',
  /** 扩展声明包含不可序列化内容 */
  NormalizeExtensionNonSerializable: 'PLOT_VANILLA_NORMALIZE_EXTENSION_NON_SERIALIZABLE',
  /** 图表扩展子节点不受支持 */
  NormalizeChartChildUnsupported: 'PLOT_VANILLA_NORMALIZE_CHART_CHILD_UNSUPPORTED',
  /** 声明来源重复 */
  NormalizeDeclarationSourceDuplicate: 'PLOT_VANILLA_NORMALIZE_DECLARATION_SOURCE_DUPLICATE',
} as const;

/** Plot Vanilla 包稳定错误码取值 */
export type RetikzPlotVanillaErrorCode = ValueOf<typeof RetikzPlotVanillaErrorCode>;

/** Plot Vanilla 包运行时错误的可选构造参数 */
export type RetikzPlotVanillaErrorOptions = Readonly<{
  /** 稳定错误码 */
  code: RetikzPlotVanillaErrorCode;
  /** 面向调用方的错误消息 */
  message?: string;
  /** 失败上下文的结构化详情 */
  details?: Readonly<Record<string, unknown>>;
  /** 导致当前错误的原始异常或值 */
  cause?: unknown;
}>;

type RetikzPlotVanillaErrorCauseOptions = Readonly<Pick<RetikzPlotVanillaErrorOptions, 'cause'>>;

const EMPTY_DETAILS = Object.freeze({});

/** Plot Vanilla 包统一的结构化错误 */
export class RetikzPlotVanillaError extends RetikzError<RetikzPlotVanillaErrorCode> {
  /**
   * 使用默认错误码创建 Plot Vanilla 错误
   * @param message 错误消息
   * @param options 可选的底层错误原因
   */
  constructor(message: string, options?: RetikzPlotVanillaErrorCauseOptions);
  /**
   * 使用结构化参数创建 Plot Vanilla 错误
   * @param options 包含错误码、消息、详情与原因的结构化选项
   */
  constructor(options: RetikzPlotVanillaErrorOptions);
  constructor(
    optionsOrMessage: RetikzPlotVanillaErrorOptions | string,
    causeOptions: RetikzPlotVanillaErrorCauseOptions = {},
  ) {
    const options: RetikzPlotVanillaErrorOptions =
      typeof optionsOrMessage === 'string'
        ? {
            code: RetikzPlotVanillaErrorCode.Default,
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
