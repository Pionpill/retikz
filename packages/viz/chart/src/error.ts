import type { ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Chart 包稳定错误码 */
export const RetikzChartErrorCode = {
  /** 未被更精确分类覆盖的通用 Chart 错误 */
  Default: 'CHART_ERROR',

  /** 未知的 Chart 类型 */
  ProviderTypeUnknown: 'CHART_PROVIDER_TYPE_UNKNOWN',
  /** Chart provider 的 family、chartType 或 mark 注册表配置无效 */
  ProviderRegistryInvalid: 'CHART_PROVIDER_REGISTRY_INVALID',
  /** 重复注册了同名的 recipe、mark 或 theme 定义 */
  ProviderDefinitionDuplicate: 'CHART_PROVIDER_DEFINITION_DUPLICATE',
  /** 依赖的 recipe、mark 或父主题定义缺失 */
  ProviderDependencyMissing: 'CHART_PROVIDER_DEPENDENCY_MISSING',
  /** 命名主题的 base 继承链存在循环 */
  ProviderThemeCycle: 'CHART_PROVIDER_THEME_CYCLE',
  /** Chart Source 的 family 与当前 provider 所属 family 不匹配 */
  ProviderFamilyMismatch: 'CHART_PROVIDER_FAMILY_MISMATCH',
  /** Chart Source 引用了未注册的 recipe、mark 或 theme 名称 */
  ProviderDefinitionUnknown: 'CHART_PROVIDER_DEFINITION_UNKNOWN',

  /** Chart Source IR 输入无效 */
  ResolveInputInvalid: 'CHART_RESOLVE_INPUT_INVALID',
  /** Chart 解析生成的 Plot IR 无效 */
  ResolvePlotInvalid: 'CHART_RESOLVE_PLOT_INVALID',
} as const;

/** Chart 包稳定错误码取值 */
export type RetikzChartErrorCode = ValueOf<typeof RetikzChartErrorCode>;

/** Chart 包运行时错误的构造参数 */
export type RetikzChartErrorOptions = Readonly<{
  /** 稳定错误码 */
  code: RetikzChartErrorCode;
  /** 面向调用方的错误消息 */
  message?: string;
  /** 失败上下文的结构化详情 */
  details?: Readonly<Record<string, unknown>>;
  /** 导致当前错误的原始异常或值 */
  cause?: unknown;
}>;

type RetikzChartErrorCauseOptions = Readonly<Pick<RetikzChartErrorOptions, 'cause'>>;

const EMPTY_DETAILS = Object.freeze({});

/** Chart 包统一的结构化错误 */
export class RetikzChartError extends RetikzError<RetikzChartErrorCode> {
  /**
   * 使用默认错误码创建 Chart 错误
   * @param message 面向调用方的错误消息
   * @param options 可选的原始异常信息
   */
  constructor(message: string, options?: RetikzChartErrorCauseOptions);
  /**
   * 使用结构化参数创建 Chart 错误
   * @param options 包含错误码、消息、详情与原因的结构化选项
   */
  constructor(options: RetikzChartErrorOptions);
  constructor(optionsOrMessage: RetikzChartErrorOptions | string, causeOptions: RetikzChartErrorCauseOptions = {}) {
    const options: RetikzChartErrorOptions =
      typeof optionsOrMessage === 'string'
        ? {
            code: RetikzChartErrorCode.Default,
            message: optionsOrMessage,
            details: { message: optionsOrMessage },
            ...causeOptions,
          }
        : optionsOrMessage;
    super({
      code: options.code,
      message: options.message ?? `Chart resolution failed: ${options.code}`,
      details: options.details ?? EMPTY_DETAILS,
      cause: options.cause,
    });
  }
}
