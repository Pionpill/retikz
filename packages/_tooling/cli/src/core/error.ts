import { RetikzError } from '@retikz/foundation';
import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';

/** 机器诊断；path 缺省表示没有可靠的 IR 位置，空串指根 */
export interface Diagnostic {
  /** 稳定诊断码 */
  code: string;
  /** 面向调用方的诊断消息 */
  message: string;
  /** 指向原始 IR 位置的 JSON Pointer；缺省表示无可靠位置，空串指根 */
  path?: string;
  /** 可选的修复提示 */
  hint?: string;
}

/** CLI 包稳定错误码 */
export const RetikzCliErrorCode = {
  /** 未被更细分错误码覆盖的 CLI 错误 */
  Default: 'CLI_ERROR',
  /** 命令行参数或用法无效 */
  Argument: 'CLI_ARGUMENT_ERROR',
  /** 输入解析、校验、体积超限或编译失败 */
  Input: 'CLI_INPUT_ERROR',
  /** PNG 输出参数超出支持范围 */
  PngOption: 'CLI_PNG_OPTION_ERROR',
  /** 可选 Canvas 后端不可用 */
  CanvasUnavailable: 'CLI_CANVAS_UNAVAILABLE',
  /** 无法定位已安装包的元数据 */
  Metadata: 'CLI_METADATA_ERROR',
} as const;

/** CLI 包稳定错误码取值 */
export type RetikzCliErrorCode = ValueOf<typeof RetikzCliErrorCode>;

/** CLI 错误附带的结构化详情 */
export type RetikzCliErrorDetails = Readonly<{
  /** 输入或编译失败对应的结构化诊断列表 */
  diagnostics?: ReadonlyArray<Diagnostic>;
  /** 对应的命令行退出码 */
  exitCode?: number;
  /** 面向机器回执的短错误码 */
  receiptCode?: string;
}>;

/** CLI 包错误的结构化构造参数 */
export type RetikzCliErrorOptions<
  TCode extends RetikzCliErrorCode = RetikzCliErrorCode,
  TDetails extends RetikzCliErrorDetails = RetikzCliErrorDetails,
> = Omit<RetikzErrorOptions<TCode, TDetails>, 'details'> &
  Readonly<{
    /** 可选的结构化详情 */
    details?: TDetails;
  }>;

const EMPTY_DETAILS: RetikzCliErrorDetails = Object.freeze({});

/**
 * CLI 包统一的结构化错误
 * @template TCode CLI 错误码的字面量类型，默认为 `RetikzCliErrorCode`
 * @template TDetails 随错误携带的结构化详情类型，默认为 `RetikzCliErrorDetails`
 */
export class RetikzCliError<
  TCode extends RetikzCliErrorCode = RetikzCliErrorCode,
  TDetails extends RetikzCliErrorDetails = RetikzCliErrorDetails,
> extends RetikzError<TCode, TDetails> {
  /**
   * 使用结构化参数创建 CLI 错误
   * @param options 错误码、消息、可选详情与原始原因
   */
  constructor(options: RetikzCliErrorOptions<TCode, TDetails>) {
    super({
      code: options.code,
      message: options.message,
      details: options.details ?? (EMPTY_DETAILS as TDetails),
      cause: options.cause,
    });
  }
}

/**
 * 判断值是否为 `RetikzCliError` 实例
 * @param value 待判断的值
 * @returns 为 `RetikzCliError` 实例时返回 `true` 并收窄类型
 */
export const isRetikzCliError = (value: unknown): value is RetikzCliError => value instanceof RetikzCliError;
