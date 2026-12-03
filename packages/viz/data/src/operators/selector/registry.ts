import { createReadonlyMap } from '@retikz/foundation';

import { RetikzDataError } from '../../error';
import type { DataRecord } from '../../shared';
import { resolveImplementationRegistry } from '../../shared';
import type { DataTransformDependency, TransformContext } from '../../transform';
import { extractStatisticOperation } from '../registry';
import type {
  AnyRowSelectorDefinition,
  AnyRowSelectorImplementation,
  AnySynchronousRowSelectorImplementation,
  RowSelection,
} from './contract';
import { BUILTIN_ROW_SELECTOR_IMPLEMENTATIONS, BUILTIN_ROW_SELECTORS } from './definitions';
import type { IRDataSelectorOperation } from './schema';

/** 默认 row selector registry 的私有稳定索引 */
const BUILTIN_ROW_SELECTOR_REGISTRY = createReadonlyMap(
  BUILTIN_ROW_SELECTORS.map(def => [extractStatisticOperation(def.schema), def] as const),
);

/**
 * 构建行选择器定义注册表，合并内置与自定义定义并校验名称冲突
 * @param custom 自定义行选择器定义列表；省略时仅包含内置定义
 * @returns 每次调用独立创建的名称到定义映射
 * @throws {RetikzDataError} 选择器名称重复或 schema 的 `kind` 字段不符合要求
 */
export const resolveRowSelectorRegistry = (
  custom?: ReadonlyArray<AnyRowSelectorDefinition>,
): Map<string, AnyRowSelectorDefinition> => {
  const registry = new Map(BUILTIN_ROW_SELECTOR_REGISTRY);

  for (const def of custom ?? []) {
    const kind = extractStatisticOperation(def.schema);
    if (registry.has(kind)) throw new RetikzDataError(`data: duplicate row selector registration: "${kind}"`);
    registry.set(kind, def);
  }

  return registry;
};

/**
 * 构建行选择器计算实现注册表，校验每个实现与已注册语义定义一一对应
 * @template TImplementation 自定义行选择器实现类型，默认限定为同步实现
 * @param definitions 已注册的行选择器语义定义映射；省略时使用 `resolveRowSelectorRegistry()`
 * @param custom 自定义行选择器计算实现列表；省略时仅包含内置实现
 * @returns 名称到计算实现的映射，保留同步或异步结果类型
 * @throws {RetikzDataError} 实现重复注册、对应定义未注册，或关联的语义定义对象不一致
 */
export const resolveRowSelectorImplementationRegistry = <
  TImplementation extends AnyRowSelectorImplementation = AnySynchronousRowSelectorImplementation,
>(
  definitions: ReadonlyMap<string, AnyRowSelectorDefinition> = resolveRowSelectorRegistry(),
  custom: ReadonlyArray<TImplementation> = [],
): Map<string, TImplementation | AnySynchronousRowSelectorImplementation> =>
  resolveImplementationRegistry(
    definitions,
    [...BUILTIN_ROW_SELECTOR_IMPLEMENTATIONS, ...custom],
    extractStatisticOperation,
  );

/** 用选中的 definition schema 收窄 selector operation */
const parseSelectorOperation = (definition: AnyRowSelectorDefinition, operation: IRDataSelectorOperation): never =>
  definition.schema.parse(operation) as never;

/** 从注册表解析 selector 定义；缺失时给出注入入口提示 */
const requireSelectorDefinition = (
  operation: IRDataSelectorOperation,
  registry: ReadonlyMap<string, AnyRowSelectorDefinition> = resolveRowSelectorRegistry(),
): AnyRowSelectorDefinition => {
  const definition = registry.get(operation.kind);
  if (definition === undefined) {
    throw new RetikzDataError(
      `data: selector kind "${operation.kind}" is not registered; pass a RowSelectorDefinition via options.rowSelectorDefinitions`,
    );
  }

  return definition;
};

/** 解析精确 selector 依赖，不执行选行 */
export const resolveSelectorDependency = (
  operation: IRDataSelectorOperation,
  registry: ReadonlyMap<string, AnyRowSelectorDefinition> = resolveRowSelectorRegistry(),
): Extract<DataTransformDependency, { type: 'selector' }> => {
  const definition = requireSelectorDefinition(operation, registry);
  return { type: 'selector', operation: definition.schema.parse(operation) as IRDataSelectorOperation, definition };
};

/** 收集 selector 会读取的源字段 */
export const selectorInputFields = (
  operation: IRDataSelectorOperation,
  registry: ReadonlyMap<string, AnyRowSelectorDefinition> = resolveRowSelectorRegistry(),
): Array<string> => {
  const definition = requireSelectorDefinition(operation, registry);
  return definition.inputFields?.(parseSelectorOperation(definition, operation)) ?? [];
};

/** 精确解析 selector operation，返回本次请求内可供多个分组复用的计算入口 */
export const resolveSelectorComputation = (
  operation: IRDataSelectorOperation,
  context: TransformContext,
): ((rows: Array<DataRecord>) => Array<RowSelection>) => {
  const registry = context.rowSelectorRegistry ?? resolveRowSelectorRegistry();
  const definition = requireSelectorDefinition(operation, registry);
  const parsed = parseSelectorOperation(definition, operation);
  const implementation = (
    context.rowSelectorImplementationRegistry ??
    resolveRowSelectorImplementationRegistry<AnySynchronousRowSelectorImplementation>(registry)
  ).get(operation.kind);
  if (implementation === undefined)
    throw new RetikzDataError(`data: selector "${operation.kind}" has no local implementation`);

  return rows => {
    let out: Array<RowSelection>;

    try {
      out = implementation.select(rows, parsed);
    } catch (cause) {
      throw new RetikzDataError(`data: selector "${operation.kind}" failed`, { cause });
    }

    context.lineage?.recordSelectorOperation({
      operation,
      rows,
      selectedRows: out.map(selection => selection.row),
      inputFields: definition.inputFields?.(parsed) ?? [],
    });

    return out;
  };
};
