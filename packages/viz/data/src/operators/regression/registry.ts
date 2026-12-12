import { RetikzDataError } from '../../error';
import { resolveImplementationRegistry } from '../../shared';
import type {
  AnyRegressionDefinition,
  AnyRegressionImplementation,
  AnySynchronousRegressionImplementation,
  RegressionResolution,
  RegressionDependency,
  RegressionFitOptions,
  RegressionModel,
  RegressionPair,
} from './contract';
import { extractRegressionKind } from './contract';
import { BUILTIN_REGRESSION_IMPLEMENTATIONS, BUILTIN_REGRESSIONS } from './definitions';
import type { IRRegressionMethod } from './schema';

/**
 * 构建回归方法定义注册表，合并内置与自定义定义并校验名称冲突
 * @param custom 自定义回归方法定义列表；省略时仅包含内置定义
 * @returns 每次调用独立创建的名称到定义映射
 * @throws {RetikzDataError} 方法名称重复或 schema 的 `kind` 字段不符合要求
 */
export const resolveRegressionRegistry = (
  custom: ReadonlyArray<AnyRegressionDefinition> = [],
): Map<string, AnyRegressionDefinition> => {
  const registry = new Map<string, AnyRegressionDefinition>();

  for (const definition of [...BUILTIN_REGRESSIONS, ...custom]) {
    const kind = extractRegressionKind(definition.schema);
    if (registry.has(kind)) throw new RetikzDataError(`data: duplicate regression registration: "${kind}"`);
    registry.set(kind, definition);
  }

  return registry;
};

/**
 * 构建回归方法计算实现注册表，校验每个实现与已注册语义定义一一对应
 * @template TImplementation 自定义回归实现类型，默认限定为同步实现
 * @param definitions 已注册的回归语义定义映射；省略时使用 `resolveRegressionRegistry()`
 * @param custom 自定义回归计算实现列表；省略时仅包含内置实现
 * @returns 名称到计算实现的映射，保留同步或异步结果类型
 * @throws {RetikzDataError} 实现重复注册、对应定义未注册，或关联的语义定义对象不一致
 */
export const resolveRegressionImplementationRegistry = <
  TImplementation extends AnyRegressionImplementation = AnySynchronousRegressionImplementation,
>(
  definitions: ReadonlyMap<string, AnyRegressionDefinition> = resolveRegressionRegistry(),
  custom: ReadonlyArray<TImplementation> = [],
): Map<string, TImplementation | AnySynchronousRegressionImplementation> =>
  resolveImplementationRegistry(definitions, [...BUILTIN_REGRESSION_IMPLEMENTATIONS, ...custom], extractRegressionKind);

/** 保留自定义回调原始异常，内置 Data 诊断不重复包装 */
const regressionBoundary = <T>(method: IRRegressionMethod, action: () => T): T => {
  try {
    return action();
  } catch (cause) {
    if (cause instanceof RetikzDataError && cause.details.regressionMethod !== undefined) throw cause;

    throw new RetikzDataError(
      `data: regression "${method.kind}" failed${cause instanceof RetikzDataError ? `: ${cause.message}` : ''}`,
      { cause, regressionMethod: method, ...(cause instanceof RetikzDataError ? { code: cause.code } : {}) },
    );
  }
};

/**
 * 解析回归方法及其传递子依赖，形成无循环的依赖树
 * @param operation 回归方法声明
 * @param registry 回归语义定义注册表；省略时使用内置注册表
 * @returns 包含规范参数与子依赖的回归依赖树
 * @throws {RetikzDataError} 方法未注册、参数校验失败或存在循环依赖时抛出
 */
export const resolveRegressionDependency = (
  operation: IRRegressionMethod,
  registry: ReadonlyMap<string, AnyRegressionDefinition> = resolveRegressionRegistry(),
): RegressionDependency => {
  const prepare = (method: IRRegressionMethod, ancestors: ReadonlyArray<string>): RegressionDependency =>
    regressionBoundary(method, () => {
      if (ancestors.includes(method.kind))
        throw new RetikzDataError(`data: cyclic regression dependency: ${[...ancestors, method.kind].join(' -> ')}`);
      const definition = registry.get(method.kind);
      if (definition === undefined) throw new RetikzDataError(`data: regression "${method.kind}" is not registered`);
      const parsed = definition.schema.parse(method) as IRRegressionMethod;
      const dependencies = (definition.dependencies?.(parsed as never) ?? []).map(child =>
        prepare(child, [...ancestors, method.kind]),
      );
      return { type: 'regression', operation: parsed, definition, dependencies };
    });
  return prepare(operation, []);
};

/**
 * 检查回归依赖树的每个节点是否均具备匹配的实现及所需的同步/异步能力
 * @param dependency 已解析的回归依赖树
 * @param implementations 回归计算实现注册表
 * @param mode 检查模式，`'sync'` 要求全树支持同步拟合，`'async'` 允许同步或异步
 * @returns 全树均具备匹配实现时返回 `true`
 * @throws {RetikzDataError} 实现关联的语义定义与依赖节点不一致时抛出
 */
export const hasRegressionImplementations = (
  dependency: RegressionDependency,
  implementations: ReadonlyMap<string, AnyRegressionImplementation>,
  mode: 'sync' | 'async' = 'async',
): boolean => {
  const implementation = implementations.get(dependency.operation.kind);
  if (implementation === undefined) return false;
  if (implementation.definition !== dependency.definition)
    throw new RetikzDataError(`data: regression "${dependency.operation.kind}" references a different Definition`);
  const dependencyMode = mode === 'async' && implementation.fitAsync !== undefined ? 'async' : 'sync';
  if (dependencyMode === 'sync' && implementation.fit === undefined) return false;
  return dependency.dependencies.every(child => hasRegressionImplementations(child, implementations, dependencyMode));
};

/** 为预测保留方法诊断与用户异常 */
const wrapRegressionModel = (method: IRRegressionMethod, model: RegressionModel): RegressionModel => ({
  predict: x =>
    regressionBoundary(method, () => {
      const value = model.predict(x);
      if (!Number.isFinite(value)) throw new RetikzDataError('data: regression produced a non-finite prediction');
      return value;
    }),
});

/** 在已预检的依赖树上同步执行，不探测 Promise 或重新解析参数 */
const fitPreparedRegression = (
  node: RegressionDependency,
  implementations: ReadonlyMap<string, AnyRegressionImplementation>,
  pairs: ReadonlyArray<RegressionPair>,
  options: RegressionFitOptions,
): RegressionModel =>
  regressionBoundary(node.operation, () => {
    const implementation = implementations.get(node.operation.kind);
    if (implementation?.fit === undefined) throw new RetikzDataError('data: missing prepared synchronous regression');
    if (options.extent !== undefined) node.definition.validateExtent?.(node.operation as never, options.extent);
    const model = implementation.fit(pairs, node.operation as never, {
      ...options,
      fitRegression: (index, observations) => {
        const child = node.dependencies.at(index);
        if (child === undefined || index < 0) throw new RetikzDataError('data: undeclared regression dependency');
        return fitPreparedRegression(child, implementations, observations, options);
      },
    });
    return wrapRegressionModel(node.operation, model);
  });

/**
 * 将已解析的回归依赖树与同步计算实现绑定为可复用的拟合句柄
 * @param dependency 已解析的回归依赖树
 * @param implementations 同步回归计算实现注册表
 * @returns 可供多个分组复用的同步拟合与预测域校验句柄
 * @throws {RetikzDataError} 依赖树中任一节点缺少同步实现时抛出
 */
export const resolvePreparedRegression = (
  dependency: RegressionDependency,
  implementations: ReadonlyMap<string, AnySynchronousRegressionImplementation>,
): RegressionResolution => {
  if (!hasRegressionImplementations(dependency, implementations, 'sync'))
    throw new RetikzDataError('data: regression dependency has no local implementation');
  return {
    fit: (pairs, options = {}) => fitPreparedRegression(dependency, implementations, pairs, options),
    validateExtent: extent =>
      regressionBoundary(dependency.operation, () =>
        dependency.definition.validateExtent?.(dependency.operation as never, extent),
      ),
  };
};

/**
 * 精确解析一次方法参数，返回可供多个分组消费的拟合入口
 * @param method 拟合方法与参数
 * @param registry 拟合语义定义；省略时使用内置定义
 * @param implementations 同步拟合实现；省略时按语义注册表建立内置实现映射
 * @returns 参数只解析一次、可用于多个分组的拟合入口
 * @throws {RetikzDataError} 方法未注册或参数解析失败；返回入口在计算失败时也会抛出
 */
export const resolveRegression = (
  method: IRRegressionMethod,
  registry: ReadonlyMap<string, AnyRegressionDefinition> = resolveRegressionRegistry(),
  implementations: ReadonlyMap<
    string,
    AnySynchronousRegressionImplementation
  > = resolveRegressionImplementationRegistry<AnySynchronousRegressionImplementation>(registry),
): RegressionResolution => {
  return resolvePreparedRegression(resolveRegressionDependency(method, registry), implementations);
};

/**
 * 在已预检的回归依赖树上执行异步拟合，按声明顺序调用子依赖并保留原始异常原因
 * @param dependency 已解析的回归依赖树
 * @param implementations 回归计算实现注册表
 * @param pairs 当前分组的有限数值观测点列表
 * @param options 可选预测区间配置
 * @returns 包装异常与非有限值检查后的回归模型 Promise
 * @throws {RetikzDataError} 实现缺失、预测域非法或拟合失败时拒绝 Promise
 */
export const fitPreparedRegressionAsync = async (
  dependency: RegressionDependency,
  implementations: ReadonlyMap<string, AnyRegressionImplementation>,
  pairs: ReadonlyArray<RegressionPair>,
  options: RegressionFitOptions = {},
): Promise<RegressionModel> => {
  try {
    const implementation = implementations.get(dependency.operation.kind);
    if (implementation === undefined) throw new RetikzDataError('data: missing prepared regression');
    if (implementation.fitAsync === undefined)
      return fitPreparedRegression(dependency, implementations, pairs, options);
    if (options.extent !== undefined)
      dependency.definition.validateExtent?.(dependency.operation as never, options.extent);
    const model = await implementation.fitAsync(pairs, dependency.operation as never, {
      ...options,
      fitRegression: (index, observations) => {
        const child = dependency.dependencies.at(index);
        if (child === undefined || index < 0) throw new RetikzDataError('data: undeclared regression dependency');
        return fitPreparedRegressionAsync(child, implementations, observations, options);
      },
    });
    return wrapRegressionModel(dependency.operation, model);
  } catch (cause) {
    return regressionBoundary(dependency.operation, () => {
      throw cause;
    });
  }
};
