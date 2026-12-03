import type { ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

import type { IRRegressionMethod } from './operators/regression';

/** `@retikz/data` 对外抛出的稳定错误码 */
export const RetikzDataErrorCode = {
  /** 通用数据层错误，未被更细分类目覆盖 */
  Default: 'DATA_ERROR',
  /** 当前回归方法不适用于给定的观测值或预测区间 */
  RegressionNotApplicable: 'DATA_REGRESSION_NOT_APPLICABLE',
} as const;

/** `@retikz/data` 稳定错误码取值 */
export type RetikzDataErrorCode = ValueOf<typeof RetikzDataErrorCode>;

/** `RetikzDataError` 构造参数 */
type RetikzDataErrorOptions = Readonly<{
  /**
   * 细分错误码
   * @default RetikzDataErrorCode.Default
   */
  code?: RetikzDataErrorCode;
  /** 触发当前错误的底层异常或原始原因 */
  cause?: unknown;
  /** 导致回归拟合失败的方法配置，便于宿主补充定位信息 */
  regressionMethod?: IRRegressionMethod;
  /** 失败变换阶段在声明数组中的零基下标 */
  operationIndex?: number;
  /** 出错的参数路径或字段名 */
  path?: string;
}>;

/**
 * `@retikz/data` 统一抛出的结构化错误
 * @description 通过 `code`、`details` 与 `cause` 携带失败原因和定位信息，供调用方按错误码分支处理
 */
export class RetikzDataError extends RetikzError<
  RetikzDataErrorCode,
  Readonly<{ message: string; regressionMethod?: IRRegressionMethod; operationIndex?: number; path?: string }>
> {
  /**
   * 创建数据层错误实例
   * @param message 面向调用者的错误描述
   * @param options 可选错误码、原始异常与定位字段
   */
  constructor(message: string, options?: RetikzDataErrorOptions) {
    super({
      code: options?.code ?? RetikzDataErrorCode.Default,
      message,
      details: {
        message,
        ...(options?.regressionMethod === undefined ? {} : { regressionMethod: options.regressionMethod }),
        ...(options?.operationIndex === undefined ? {} : { operationIndex: options.operationIndex }),
        ...(options?.path === undefined ? {} : { path: options.path }),
      },
      cause: options?.cause,
    });
  }
}
