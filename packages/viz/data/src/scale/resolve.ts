import { RetikzDataError } from '../error';
import { BUILTIN_SCALES } from './builtins';
import type { ScaleDefinition, ScaleResolution, ScaleResolveContext } from './contract';
import { ScaleOperationSchema } from './schema';
import type { IRDataScaleOperation } from './schema';

/**
 * 构建通用标量映射注册表，合并内置映射与自定义映射
 * @param definitions 自定义映射定义列表；省略时仅包含内置映射
 * @returns 只读的映射类型名到定义映射
 * @throws {RetikzDataError} 自定义映射类型名与内置或其他自定义名称重复
 */
export const resolveScaleRegistry = (
  definitions: ReadonlyArray<ScaleDefinition> = [],
): ReadonlyMap<string, ScaleDefinition> => {
  const registry = new Map<string, ScaleDefinition>();
  for (const definition of [...BUILTIN_SCALES, ...definitions]) {
    if (registry.has(definition.type)) throw new RetikzDataError(`duplicate scale type: ${definition.type}`);
    registry.set(definition.type, definition);
  }
  return registry;
};

const builtinRegistry = resolveScaleRegistry();

/** 将第三方延迟回调异常归入 Data 边界，同时保留动态数学结果 */
const protectScaleResolution = (resolution: ScaleResolution, type: string): ScaleResolution => {
  const invoke = <TResult>(callback: () => TResult): TResult => {
    try {
      return callback();
    } catch (cause) {
      if (cause instanceof RetikzDataError) throw cause;
      throw new RetikzDataError(`scale evaluation failed: ${type}`, { cause });
    }
  };

  const { ticks, invert, rebuild } = resolution;

  return {
    map: value => invoke(() => resolution.map(value)),
    get domain() {
      return invoke(() => resolution.domain);
    },
    get range() {
      return invoke(() => resolution.range);
    },
    ticks: ticks === undefined ? undefined : count => invoke(() => ticks(count)),
    invert: invert === undefined ? undefined : value => invoke(() => invert(value)),
    rebuild:
      rebuild === undefined ? undefined : options => invoke(() => protectScaleResolution(rebuild(options), type)),
    get bandwidth() {
      return invoke(() => resolution.bandwidth);
    },
    get step() {
      return invoke(() => resolution.step);
    },
    get thresholds() {
      return invoke(() => resolution.thresholds);
    },
  };
};

/**
 * 在外部输入边界校验映射声明及其专有参数
 * @param input 待校验的原始输入对象
 * @param registry 映射定义注册表；省略时使用内置映射注册表
 * @returns 经过公共 schema 与对应映射 `paramsSchema` 解析后的映射声明
 * @throws {RetikzDataError} 输入结构非法、映射类型未注册或专有参数校验失败
 */
export const parseScaleOperation = (
  input: unknown,
  registry: ReadonlyMap<string, ScaleDefinition> = builtinRegistry,
): IRDataScaleOperation => {
  try {
    const operation = ScaleOperationSchema.parse(input);
    const definition = registry.get(operation.type);
    if (definition === undefined) throw new RetikzDataError(`unregistered scale type: ${operation.type}`);
    return { ...operation, params: definition.paramsSchema.parse(operation.params ?? {}) };
  } catch (cause) {
    if (cause instanceof RetikzDataError) throw cause;
    throw new RetikzDataError('invalid scale operation', { cause });
  }
};

/**
 * 根据映射声明与样本数据构建可执行的标量映射
 * @description `operation` 中显式提供的 `domain` / `range` 优先于 `context` 中的对应字段；返回的映射方法会把第三方异常统一包装为 `RetikzDataError`
 * @param operation 已类型化的映射声明
 * @param context 可选运行时上下文（样本值、默认范围与插值器）；省略 `values` 时按空数组处理
 * @param registry 映射定义注册表；省略时使用内置映射注册表
 * @returns 独立的标量映射结果对象
 * @throws {RetikzDataError} 映射类型未注册，或映射解析过程失败
 * @example
 * ```ts
 * import { BuiltinDataScale, resolveScale } from '@retikz/data';
 *
 * const scale = resolveScale(
 *   { type: BuiltinDataScale.Linear, domain: [0, 100], range: [0, 400] },
 * );
 * const px = scale.map(25); // 100
 * ```
 */
export const resolveScale = (
  operation: IRDataScaleOperation,
  context: Partial<ScaleResolveContext> = {},
  registry: ReadonlyMap<string, ScaleDefinition> = builtinRegistry,
): ScaleResolution => {
  const definition = registry.get(operation.type);
  if (definition === undefined) throw new RetikzDataError(`unregistered scale type: ${operation.type}`);
  try {
    return protectScaleResolution(
      definition.resolve(
        {
          ...context,
          values: context.values ?? [],
          domain: operation.domain ?? context.domain,
          range: operation.range ?? context.range,
        },
        operation.params ?? {},
      ),
      operation.type,
    );
  } catch (cause) {
    if (cause instanceof RetikzDataError) throw cause;
    throw new RetikzDataError(`scale resolution failed: ${operation.type}`, { cause });
  }
};
