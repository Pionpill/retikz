import type { ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Core 包稳定错误码 */
export const RetikzCoreErrorCode = {
  /** 未被更精确分类覆盖的 Core 错误 */
  Default: 'CORE_ERROR',
  /** 输入或扩展产物违反公共契约 */
  ContractViolation: 'CORE_CONTRACT_VIOLATION',
  /** 公共 contract 无效 */
  Contract: 'CORE_CONTRACT_ERROR',
  /** 颜色处理失败 */
  Color: 'CORE_COLOR_ERROR',
  /** 编译阶段失败 */
  Compile: 'CORE_COMPILE_ERROR',
  /** 编译内部不变量被破坏 */
  CompileInvariantViolation: 'CORE_COMPILE_INVARIANT_VIOLATION',
  /** Layout probe 可恢复失败 */
  CompileLayoutProbeRecoverable: 'CORE_COMPILE_LAYOUT_PROBE_RECOVERABLE',
  /** 几何计算失败 */
  Geometry: 'CORE_GEOMETRY_ERROR',
  /** JSON 数据无效 */
  Json: 'CORE_JSON_ERROR',
  /** 解析输入失败 */
  Parse: 'CORE_PARSE_ERROR',
  /** Provider 注册或解析失败 */
  Provider: 'CORE_PROVIDER_ERROR',
  /** 领域解析失败 */
  Resolve: 'CORE_RESOLVE_ERROR',
  /** Schema 构造或校验失败 */
  Schema: 'CORE_SCHEMA_ERROR',
} as const;

/** Core 包稳定错误码取值 */
export type RetikzCoreErrorCode = ValueOf<typeof RetikzCoreErrorCode>;

/**
 * Core 包错误的结构化构造参数
 * @template TCode 错误码的字面量类型，默认为 `RetikzCoreErrorCode`
 * @template TDetails 随错误携带的结构化详情类型，默认为只读字符串键值记录
 */
export type RetikzCoreErrorOptions<
  TCode extends RetikzCoreErrorCode = RetikzCoreErrorCode,
  TDetails extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>,
> = Readonly<{
  /** 稳定错误码 */
  code: TCode;
  /** 面向调用方的错误消息 */
  message: string;
  /** 失败上下文的结构化详情 */
  details?: TDetails;
  /** 导致当前失败的原始异常或值 */
  cause?: unknown;
}>;

type RetikzCoreErrorCauseOptions<TDetails extends Readonly<Record<string, unknown>>> = Readonly<
  Pick<RetikzCoreErrorOptions<RetikzCoreErrorCode, TDetails>, 'details' | 'cause'>
>;

const EMPTY_DETAILS = Object.freeze({});

/**
 * Core 包统一的结构化错误
 * @template TCode 错误码的字面量类型，默认为 `RetikzCoreErrorCode`
 * @template TDetails 随错误携带的结构化详情类型，默认为只读字符串键值记录
 */
export class RetikzCoreError<
  TCode extends RetikzCoreErrorCode = RetikzCoreErrorCode,
  TDetails extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>,
> extends RetikzError<TCode, TDetails> {
  /**
   * 使用默认错误码创建 Core 错误
   * @param message 面向调用方的错误消息
   */
  constructor(message: string);
  /**
   * 使用结构化参数创建 Core 错误
   * @param options 错误码、消息、详情与可选的原始原因
   */
  constructor(options: RetikzCoreErrorOptions<TCode, TDetails>);
  /**
   * 使用显式错误码与消息创建 Core 错误
   * @param code 稳定错误码
   * @param message 面向调用方的错误消息
   * @param options 可选的详情与原始原因
   */
  constructor(code: TCode, message: string, options?: RetikzCoreErrorCauseOptions<TDetails>);
  constructor(
    optionsOrMessageOrCode: RetikzCoreErrorOptions<TCode, TDetails> | string,
    message?: string,
    causeOptions: RetikzCoreErrorCauseOptions<TDetails> = {},
  ) {
    const options: RetikzCoreErrorOptions<TCode, TDetails> =
      typeof optionsOrMessageOrCode !== 'string'
        ? optionsOrMessageOrCode
        : message === undefined
          ? { code: RetikzCoreErrorCode.Default as TCode, message: optionsOrMessageOrCode }
          : { code: optionsOrMessageOrCode as TCode, message, ...causeOptions };
    super({
      code: options.code,
      message: options.message,
      details: options.details ?? (EMPTY_DETAILS as unknown as TDetails),
      cause: options.cause,
    });
  }
}
