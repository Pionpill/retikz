import type { ZodType } from 'zod';

import type { DataRecord } from '../../shared';
import type { DataTransformOutputDescriptor, TransformContext } from '../../transform';
import type { IRDataReducerOperation } from './schema';

/**
 * 统计归约算子的运行时定义
 * @description 声明归约参数校验、依赖的输入字段与输出字段模型；定义对象仅在运行时注册使用，JSON IR 中只保存 `IRDataReducerOperation`
 * @template TReducerSource 归约 schema 接受的原始声明类型
 * @template TReducerOperation schema 解析后用于字段分析与计算的归约参数类型
 */
export type StatisticsReducerDefinition<
  TReducerSource extends IRDataReducerOperation = IRDataReducerOperation,
  TReducerOperation = TReducerSource,
> = {
  /** 归约操作 schema，必须包含非空 `kind` 字面量作为注册键 */
  schema: ZodType<TReducerOperation, TReducerSource>;
  /** 声明该归约读取的源字段名，参与严格模型校验 */
  inputFields?: (operation: TReducerOperation) => Array<string>;
  /** 声明该归约产出的全部输出字段及其类型；无确定类型或非标量输出可省略 `type` */
  outputs: (operation: TReducerOperation) => Array<DataTransformOutputDescriptor>;
};

/**
 * 定义一个统计归约算子，保留 schema、输入字段与输出声明之间的类型关联
 * @template TReducerSource 归约 schema 接受的原始声明类型
 * @template TReducerOperation schema 解析后用于字段分析与计算的归约参数类型
 * @param def 归约定义对象；不会自动注册
 * @returns 原样返回传入的定义对象
 */
export const defineStatisticsReducer = <
  TReducerSource extends IRDataReducerOperation,
  TReducerOperation = TReducerSource,
>(
  def: StatisticsReducerDefinition<TReducerSource, TReducerOperation>,
): StatisticsReducerDefinition<TReducerSource, TReducerOperation> => def;

/**
 * 注册表存放异构统计归约定义时使用的擦除类型
 * @description 调用 `inputFields` 或 `outputs` 前必须先用对应 `schema` 解析参数
 */
export type AnyStatisticsReducerDefinition = {
  /** 用于解析具体归约参数的 schema */
  schema: ZodType;
  /** 列出归约读取的输入字段；调用前须用 `schema` 解析参数 */
  inputFields?: (operation: never) => Array<string>;
  /** 声明归约产出的全部字段及其类型；调用前须用 `schema` 解析参数 */
  outputs: (operation: never) => Array<DataTransformOutputDescriptor>;
};

/**
 * 统计归约算子的计算实现
 * @template TSource 对应定义 schema 接受的原始声明类型
 * @template TOperation schema 解析后传给 `reduce` 的参数类型
 * @template TResult 归约结果记录或其 Promise 类型
 */
export type StatisticsReducerImplementation<
  TSource extends IRDataReducerOperation = IRDataReducerOperation,
  TOperation = TSource,
  TResult extends DataRecord | Promise<DataRecord> = DataRecord | Promise<DataRecord>,
> = Readonly<{
  /** 关联的统计归约语义定义 */
  definition: StatisticsReducerDefinition<TSource, TOperation>;
  /** 对当前分组的数据行执行归约，返回包含声明输出字段的记录 */
  reduce: (rows: Array<DataRecord>, operation: TOperation, context: TransformContext) => TResult;
}>;

/**
 * 定义统计归约的计算实现，保留语义定义与 `reduce` 参数的类型关联
 * @template TSource 对应定义 schema 接受的原始声明类型
 * @template TOperation schema 解析后传给 `reduce` 的参数类型
 * @template TResult 归约结果记录或其 Promise 类型
 * @param implementation 归约计算实现；不会自动注册
 * @returns 原样返回传入的实现对象
 */
export const defineStatisticsReducerImplementation = <
  TSource extends IRDataReducerOperation,
  TOperation,
  TResult extends DataRecord | Promise<DataRecord>,
>(
  implementation: StatisticsReducerImplementation<TSource, TOperation, TResult>,
): StatisticsReducerImplementation<TSource, TOperation, TResult> => implementation;

/** 注册表存放异构统计归约实现时使用的类型 */
export type AnyStatisticsReducerImplementation = Readonly<{
  /** 关联的统计归约语义定义 */
  definition: AnyStatisticsReducerDefinition;
  /** 对已解析参数执行归约计算 */
  reduce: (rows: Array<DataRecord>, operation: never, context: TransformContext) => DataRecord | Promise<DataRecord>;
}>;

/** 仅允许同步返回的统计归约计算实现 */
export type AnySynchronousStatisticsReducerImplementation = Omit<AnyStatisticsReducerImplementation, 'reduce'> &
  Readonly<{
    /** 同步执行归约计算，不返回 Promise */
    reduce: (rows: Array<DataRecord>, operation: never, context: TransformContext) => DataRecord;
  }>;
