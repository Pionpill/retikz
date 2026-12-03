import type { ValueOf } from './types';

/**
 * Retikz 结构化领域错误的基础构造参数
 *
 * @template TCode 错误分类代码的字符串类型
 * @template TDetails 与错误代码关联的结构化详情类型
 */
export type RetikzErrorOptions<TCode extends string, TDetails extends Readonly<Record<string, unknown>>> = Readonly<{
  /** 结构化错误的分类代码 */
  code: TCode;
  /** 面向调用方的错误消息 */
  message: string;
  /** 与错误代码关联的结构化错误详情 */
  details: TDetails;
  /**
   * 导致当前错误的原始异常或值
   * @default undefined
   */
  cause?: unknown;
}>;

/**
 * Retikz 结构化领域错误的基础骨架
 *
 * @template TCode 错误分类代码的字符串类型
 * @template TDetails 与错误代码关联的结构化详情类型
 */
export class RetikzError<
  TCode extends string = string,
  TDetails extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>,
> extends Error {
  /** 结构化错误的分类代码 */
  readonly code: TCode;

  /** 与错误代码关联的结构化错误详情 */
  readonly details: TDetails;

  /**
   * 导致当前错误的原始异常或值
   * @default undefined
   */
  readonly cause?: unknown;

  /**
   * 使用结构化参数创建领域错误，保留原始 cause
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
  /** 未被更精确分类覆盖的 Foundation 错误 */
  Default: 'FOUNDATION_ERROR',
  /** 字符串为空或只包含空白 */
  NonEmptyStringRequired: 'FOUNDATION_NON_EMPTY_STRING_REQUIRED',
  /** 数值不是严格大于零的有限数 */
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
 * Foundation 原子契约失败的统一结构化错误
 *
 * @template TCode Foundation 错误码的具体字面量类型
 * @template TDetails 与 Foundation 错误码关联的结构化详情类型
 */
export class RetikzFoundationError<
  TCode extends RetikzFoundationErrorCode = RetikzFoundationErrorCode,
  TDetails extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>,
> extends RetikzError<TCode, TDetails> {
  /** 使用默认错误码创建 Foundation 错误 */
  constructor(message: string);
  /** 使用结构化参数创建 Foundation 错误 */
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
 * 判断动态值是否继承自 Retikz 结构化领域错误
 * @param value 待判断的动态值
 * @returns 是否为 RetikzError 实例；返回 true 时收窄类型
 */
export const isRetikzError = (value: unknown): value is RetikzError => value instanceof RetikzError;
