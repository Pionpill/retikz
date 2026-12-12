import { createReadonlyMap } from '@retikz/foundation';

import { RetikzDataError } from '../../error';
import type { DataRecord } from '../../shared';
import { resolveImplementationRegistry } from '../../shared';
import type { DataTransformDependency, DataTransformOutputDescriptor, TransformContext } from '../../transform';
import { extractStatisticOperation } from '../registry';
import type {
  AnyStatisticsReducerDefinition,
  AnyStatisticsReducerImplementation,
  AnySynchronousStatisticsReducerImplementation,
} from './contract';
import { BUILTIN_STATISTICS_REDUCER_IMPLEMENTATIONS, BUILTIN_STATISTICS_REDUCERS } from './definitions';
import type { IRDataReducerOperation } from './schema';

/** 默认统计归约定义注册表的只读索引 */
const BUILTIN_STATISTICS_REDUCER_REGISTRY = createReadonlyMap(
  BUILTIN_STATISTICS_REDUCERS.map(def => [extractStatisticOperation(def.schema), def] as const),
);

/**
 * 构建统计归约定义注册表，合并内置与自定义定义并校验名称冲突
 * @param custom 自定义统计归约定义列表；省略时仅包含内置定义
 * @returns 每次调用独立创建的名称到定义映射
 * @throws {RetikzDataError} 归约名称重复或 schema 的 `kind` 字段不符合要求
 */
export const resolveStatisticsReducerRegistry = (
  custom?: ReadonlyArray<AnyStatisticsReducerDefinition>,
): Map<string, AnyStatisticsReducerDefinition> => {
  const registry = new Map(BUILTIN_STATISTICS_REDUCER_REGISTRY);

  for (const def of custom ?? []) {
    const kind = extractStatisticOperation(def.schema);
    if (registry.has(kind)) throw new RetikzDataError(`data: duplicate statistics reducer registration: "${kind}"`);
    registry.set(kind, def);
  }

  return registry;
};

/**
 * 构建统计归约计算实现注册表，校验每个实现与已注册语义定义一一对应
 * @template TImplementation 自定义归约实现类型，默认限定为同步实现
 * @param definitions 已注册的统计归约语义定义映射；省略时使用 `resolveStatisticsReducerRegistry()`
 * @param custom 自定义归约计算实现列表；省略时仅包含内置实现
 * @returns 名称到计算实现的映射，保留同步或异步结果类型
 * @throws {RetikzDataError} 实现重复注册、对应定义未注册，或关联的语义定义对象不一致
 */
export const resolveStatisticsReducerImplementationRegistry = <
  TImplementation extends AnyStatisticsReducerImplementation = AnySynchronousStatisticsReducerImplementation,
>(
  definitions: ReadonlyMap<string, AnyStatisticsReducerDefinition> = resolveStatisticsReducerRegistry(),
  custom: ReadonlyArray<TImplementation> = [],
): Map<string, TImplementation | AnySynchronousStatisticsReducerImplementation> =>
  resolveImplementationRegistry(
    definitions,
    [...BUILTIN_STATISTICS_REDUCER_IMPLEMENTATIONS, ...custom],
    extractStatisticOperation,
  );

/** 使用命中的归约定义 Schema 精确解析并收窄参数 */
const parseReducerOperation = (definition: AnyStatisticsReducerDefinition, operation: IRDataReducerOperation): never =>
  definition.schema.parse(operation) as never;

/** 从注册表查询统计归约定义，未注册时抛出带注册入口提示的错误 */
const requireReducerDefinition = (
  operation: IRDataReducerOperation,
  registry: ReadonlyMap<string, AnyStatisticsReducerDefinition> = resolveStatisticsReducerRegistry(),
): AnyStatisticsReducerDefinition => {
  const definition = registry.get(operation.kind);
  if (definition === undefined) {
    throw new RetikzDataError(
      `data: reducer kind "${operation.kind}" is not registered; pass a StatisticsReducerDefinition via options.statisticsReducerDefinitions`,
    );
  }

  return definition;
};

/**
 * 解析并校验统计归约依赖声明
 * @param operation 归约操作声明
 * @param registry 统计归约注册表；省略时使用内置注册表
 * @returns 绑定了语义定义与规范参数的归约依赖描述
 */
export const resolveReducerDependency = (
  operation: IRDataReducerOperation,
  registry: ReadonlyMap<string, AnyStatisticsReducerDefinition> = resolveStatisticsReducerRegistry(),
): Extract<DataTransformDependency, { type: 'reducer' }> => {
  const definition = requireReducerDefinition(operation, registry);
  return { type: 'reducer', operation: definition.schema.parse(operation) as IRDataReducerOperation, definition };
};

/**
 * 收集统计归约操作读取的输入字段列表
 * @param operation 归约操作声明
 * @param registry 统计归约注册表；省略时使用内置注册表
 * @returns 依赖的输入字段名数组
 */
export const reducerInputFields = (
  operation: IRDataReducerOperation,
  registry: ReadonlyMap<string, AnyStatisticsReducerDefinition> = resolveStatisticsReducerRegistry(),
): Array<string> => {
  const definition = requireReducerDefinition(operation, registry);
  return definition.inputFields?.(parseReducerOperation(definition, operation)) ?? [];
};

/**
 * 收集统计归约操作产出的派生字段名列表
 * @param operation 归约操作声明
 * @param registry 统计归约注册表；省略时使用内置注册表
 * @returns 派生输出字段名数组
 */
export const reducerOutputFields = (
  operation: IRDataReducerOperation,
  registry: ReadonlyMap<string, AnyStatisticsReducerDefinition> = resolveStatisticsReducerRegistry(),
): Array<string> => {
  const definition = requireReducerDefinition(operation, registry);
  const parsed = parseReducerOperation(definition, operation);
  return definition.outputs(parsed).map(descriptor => descriptor.field);
};

/**
 * 解析统计归约定义声明的带类型标量输出字段描述
 * @param operation 归约操作声明
 * @param registry 统计归约注册表；省略时使用内置注册表
 * @returns 输出字段及其测量类型描述数组
 */
export const reducerOutputDescriptors = (
  operation: IRDataReducerOperation,
  registry: ReadonlyMap<string, AnyStatisticsReducerDefinition> = resolveStatisticsReducerRegistry(),
): Array<DataTransformOutputDescriptor> => {
  const definition = requireReducerDefinition(operation, registry);
  return definition.outputs(parseReducerOperation(definition, operation));
};

/**
 * 解析统计归约操作并绑定同步计算实现，返回可供多个分组复用的执行函数
 * @param operation 归约操作声明
 * @param context 当前变换上下文，提供归约注册表、实现映射与可选血缘记录器
 * @returns 接收单组数据行并返回归约结果记录的函数
 */
export const resolveReducerComputation = (
  operation: IRDataReducerOperation,
  context: TransformContext,
): ((rows: Array<DataRecord>) => DataRecord) => {
  const registry = context.statisticsReducerRegistry ?? resolveStatisticsReducerRegistry();
  const definition = requireReducerDefinition(operation, registry);
  const parsed = parseReducerOperation(definition, operation);
  const implementation = (
    context.statisticsReducerImplementationRegistry ??
    resolveStatisticsReducerImplementationRegistry<AnySynchronousStatisticsReducerImplementation>(registry)
  ).get(operation.kind);
  if (implementation === undefined)
    throw new RetikzDataError(`data: reducer "${operation.kind}" has no local implementation`);

  return rows => {
    let out: DataRecord;

    try {
      out = implementation.reduce(rows, parsed, context);
    } catch (cause) {
      throw new RetikzDataError(`data: reducer "${operation.kind}" failed`, { cause });
    }

    const outputFields = definition.outputs(parsed).map(descriptor => descriptor.field);
    context.lineage?.recordReducerOperation({
      operation,
      rows,
      inputFields: definition.inputFields?.(parsed) ?? [],
      outputFields,
    });

    return out;
  };
};
