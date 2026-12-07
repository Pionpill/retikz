import type { ValueOf } from './types';

/**
 * Retikz 结构化错误的构造参数
 * @template TCode 错误分类代码的字符串类型，默认为 `string`
 * @template TDetails 与错误代码关联的结构化详情类型，默认为只读字符串键值记录
 */
export type RetikzErrorOptions<
  TCode extends string = string,
  TDetails extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>,
> = Readonly<{
  /** 错误分类代码 */
  code: TCode;
  /** 面向调用方的错误消息 */
  message: string;
  /** 与错误代码关联的结构化详情 */
  details: TDetails;
  /** 导致当前错误的原始异常或值 */
  cause?: unknown;
}>;

/**
 * Retikz 结构化错误的基类
 * @template TCode 错误分类代码的字符串类型，默认为 `string`
 * @template TDetails 与错误代码关联的结构化详情类型，默认为只读字符串键值记录
 */
export class RetikzError<
  TCode extends string = string,
  TDetails extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>,
> extends Error {
  /** 错误分类代码 */
  readonly code: TCode;

  /** 与错误代码关联的结构化详情 */
  readonly details: TDetails;

  /** 导致当前错误的原始异常或值 */
  readonly cause?: unknown;

  /**
   * 使用结构化参数创建错误实例，并保留原始 `cause`
   * @param options 错误代码、消息、详情与可选的原始原因
   */
  constructor(options: RetikzErrorOptions<TCode, TDetails>) {
    super(options.message, { cause: options.cause });
    this.name = new.target.name;
    this.code = options.code;
    this.details = options.details;
    this.cause = options.cause;
  }
}

/** Foundation 包稳定错误码 */
export const RetikzFoundationErrorCode = {
  /** 未被更细分错误码覆盖的通用 Foundation 错误 */
  Default: 'FOUNDATION_ERROR',
  /** 字符串为空或只包含空白 */
  NonEmptyStringRequired: 'FOUNDATION_NON_EMPTY_STRING_REQUIRED',
  /** 数值不是严格大于 0 的有限数 */
  PositiveNumberRequired: 'FOUNDATION_POSITIVE_NUMBER_REQUIRED',
  /** JSON 数据无效 */
  Json: 'FOUNDATION_JSON_ERROR',
  /** 静态颜色解析或不透明预合成输入无效 */
  Color: 'FOUNDATION_COLOR_ERROR',
} as const;

/** Foundation 包稳定错误码取值 */
export type RetikzFoundationErrorCode = ValueOf<typeof RetikzFoundationErrorCode>;

const EMPTY_DETAILS = Object.freeze({});

/**
 * Foundation 包的统一结构化错误
 * @template TCode Foundation 错误码的具体字面量类型，默认为 `RetikzFoundationErrorCode`
 * @template TDetails 与错误码关联的结构化详情类型，默认为只读字符串键值记录
 */
export class RetikzFoundationError<
  TCode extends RetikzFoundationErrorCode = RetikzFoundationErrorCode,
  TDetails extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>,
> extends RetikzError<TCode, TDetails> {
  /**
   * 使用默认错误码创建 Foundation 错误
   * @param message 面向调用方的错误消息
   */
  constructor(message: string);
  /**
   * 使用结构化参数创建 Foundation 错误
   * @param options 错误码、消息、详情与可选的原始原因
   */
  constructor(options: RetikzErrorOptions<TCode, TDetails>);
  constructor(optionsOrMessage: RetikzErrorOptions<TCode, TDetails> | string) {
    super(
      typeof optionsOrMessage === 'string'
        ? {
            code: RetikzFoundationErrorCode.Default as TCode,
            message: optionsOrMessage,
            details: EMPTY_DETAILS as TDetails,
          }
        : optionsOrMessage,
    );
  }
}

/**
 * 判断值是否为 `RetikzError` 实例（含子类）
 * @param value 待判断的值
 * @returns 为 `RetikzError` 实例时返回 `true` 并收窄类型
 */
export const isRetikzError = (value: unknown): value is RetikzError => value instanceof RetikzError;
