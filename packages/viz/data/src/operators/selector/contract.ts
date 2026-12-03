import type { ZodType } from 'zod';

import type { DataRecord } from '../../shared';
import type { IRDataSelectorOperation } from './schema';

/** 行选择器的单条选中结果 */
export type RowSelection = {
  /** 被选中的原始数据行 */
  row: DataRecord;
  /** 可选的一基排名；`select` 变换配置 `rankAs` 时会写入输出行 */
  rank?: number;
};

/**
 * 行选择器的运行时定义
 * @description 可用于 `select` 变换及显式支持的宿主变换；`annotate` 变换仅支持内置单行选择器子集。定义对象仅在运行时注册，不进入 JSON IR
 * @template TSelectorSource 选择器 schema 接受的原始声明类型
 * @template TSelectorOperation schema 解析后用于字段分析与选择的参数类型
 */
export type RowSelectorDefinition<
  TSelectorSource extends IRDataSelectorOperation = IRDataSelectorOperation,
  TSelectorOperation = TSelectorSource,
> = {
  /** 选择器操作 schema，必须包含非空 `kind` 字面量作为注册键 */
  schema: ZodType<TSelectorOperation, TSelectorSource>;
  /** 声明该选择器读取的源字段名，参与严格模型校验 */
  inputFields?: (operation: TSelectorOperation) => Array<string>;
};

/**
 * 定义一个行选择器，保留 schema 与输入字段声明之间的类型关联
 * @template TSelectorSource 选择器 schema 接受的原始声明类型
 * @template TSelectorOperation schema 解析后用于字段分析与选择的参数类型
 * @param def 选择器定义对象；不会自动注册
 * @returns 原样返回传入的定义对象
 */
export const defineRowSelector = <
  TSelectorSource extends IRDataSelectorOperation,
  TSelectorOperation = TSelectorSource,
>(
  def: RowSelectorDefinition<TSelectorSource, TSelectorOperation>,
): RowSelectorDefinition<TSelectorSource, TSelectorOperation> => def;

/**
 * 注册表存放异构行选择器定义时使用的擦除类型
 * @description 调用 `inputFields` 前必须先用对应 `schema` 解析参数
 */
export type AnyRowSelectorDefinition = {
  /** 用于解析具体选择器参数的 schema */
  schema: ZodType;
  /** 列出选择器读取的输入字段；调用前须用 `schema` 解析参数 */
  inputFields?: (operation: never) => Array<string>;
};

/**
 * 行选择器的计算实现
 * @template TSource 对应定义 schema 接受的原始声明类型
 * @template TOperation schema 解析后传给 `select` 的参数类型
 * @template TResult 选中结果数组或其 Promise 类型
 */
export type RowSelectorImplementation<
  TSource extends IRDataSelectorOperation = IRDataSelectorOperation,
  TOperation = TSource,
  TResult extends Array<RowSelection> | Promise<Array<RowSelection>> =
    | Array<RowSelection>
    | Promise<Array<RowSelection>>,
> = Readonly<{
  /** 关联的行选择器语义定义 */
  definition: RowSelectorDefinition<TSource, TOperation>;
  /** 从当前分组候选行中筛选出目标行及可选一基排名 */
  select: (rows: Array<DataRecord>, operation: TOperation) => TResult;
}>;

/**
 * 定义行选择器的计算实现，保留语义定义与 `select` 参数的类型关联
 * @template TSource 对应定义 schema 接受的原始声明类型
 * @template TOperation schema 解析后传给 `select` 的参数类型
 * @template TResult 选中结果数组或其 Promise 类型
 * @param implementation 选择器计算实现；不会自动注册
 * @returns 原样返回传入的实现对象
 */
export const defineRowSelectorImplementation = <
  TSource extends IRDataSelectorOperation,
  TOperation,
  TResult extends Array<RowSelection> | Promise<Array<RowSelection>>,
>(
  implementation: RowSelectorImplementation<TSource, TOperation, TResult>,
): RowSelectorImplementation<TSource, TOperation, TResult> => implementation;

/** 注册表存放异构行选择器实现时使用的类型 */
export type AnyRowSelectorImplementation = Readonly<{
  /** 关联的行选择器语义定义 */
  definition: AnyRowSelectorDefinition;
  /** 对已解析参数执行行选择 */
  select: (rows: Array<DataRecord>, operation: never) => Array<RowSelection> | Promise<Array<RowSelection>>;
}>;

/** 仅允许同步返回的行选择器计算实现 */
export type AnySynchronousRowSelectorImplementation = Omit<AnyRowSelectorImplementation, 'select'> &
  Readonly<{
    /** 同步执行行选择，不返回 Promise */
    select: (rows: Array<DataRecord>, operation: never) => Array<RowSelection>;
  }>;
