import type { DataTransformResult, InputDataTransformStage, ExternalDatasets, DataRecord } from '@retikz/data';
import {
  applyTransformsToDataView,
  assertDataTransformModel,
  assertFieldOrders,
  resolveFieldOrderRegistry,
  assertDataTransformResult,
  collectFormatFields,
  collectTransformFields,
  createDataTransformExecutor,
  createDataView,
  createDataLineageRecorder,
  DEFAULT_TRANSFORM_CONTEXT,
  describeDataTransformInput,
  resolveDataRows,
  resolveDataExecution,
  resolveDataTransforms,
  resolveFieldTypes,
  resolveFieldPath,
  resolveFormatRegistry,
  resolveTransformRegistry,
  resolveTransformImplementationRegistry,
  resolveStatisticsReducerRegistry,
  resolveStatisticsReducerImplementationRegistry,
  resolveRowSelectorRegistry,
  resolveRowSelectorImplementationRegistry,
  resolveRegressionRegistry,
  resolveRegressionImplementationRegistry,
  copyRowWithoutSourceIndices,
} from '@retikz/data';

import type { TableDataOptions, TableDataPreparation, TableDataPreparationOptions } from '../contract';
import { RetikzTableError } from '../error';
import type { IRDetailTable, IRTable } from '../schemas';

/** 构建所有表格数据入口共享的 Data 语义注册表与默认上下文 */
const tableDataRegistries = (options: TableDataOptions) => {
  const transformRegistry = resolveTransformRegistry(options.transformDefinitions);
  const context = {
    ...DEFAULT_TRANSFORM_CONTEXT,
    statisticsReducerRegistry: resolveStatisticsReducerRegistry(options.statisticsReducerDefinitions),
    rowSelectorRegistry: resolveRowSelectorRegistry(options.rowSelectorDefinitions),
    regressionRegistry: resolveRegressionRegistry(options.regressionDefinitions),
  };

  return { transformRegistry, context };
};

/** 对原始数据行应用源格式解析并构造完整数据视图结果 */
const tableRowsResult = (spec: IRTable, rows: Array<DataRecord>, options: TableDataOptions): DataTransformResult => {
  const fields = new Set(spec.data?.model?.map(field => field.name) ?? rows.flatMap(row => Object.keys(row)));
  const registries = tableDataRegistries(options);
  const required = new Set<string>();
  const derived = new Set<string>();

  const addField = (field: string | undefined): void => {
    if (field !== undefined) required.add(field);
  };

  for (const declaration of spec.transform ?? [])
    collectTransformFields(
      declaration.operation,
      { addField, addFields: (...names) => names.forEach(addField) },
      derived,
      registries.transformRegistry,
      { ...registries.context, model: spec.data?.model },
    );

  if (spec.structure.kind === 'detail')
    for (const column of (spec as IRDetailTable).structure.columns) required.add(column.field);
  if (spec.data?.model === undefined) for (const field of required) if (!derived.has(field)) fields.add(field);
  const types = resolveFieldTypes(spec.data?.model, rows, fields);
  const formats = collectFormatFields(
    spec.data?.model,
    types,
    fields,
    resolveFormatRegistry(options.formatDefinitions),
  );
  const parsedTypes = spec.transform?.length
    ? formats.fieldTypeMap
    : new Map([...formats.fieldTypeMap].filter(([name]) => formats.parsers.has(name)));
  const normalized = parsedTypes.size === 0 ? rows : resolveDataRows(rows, parsedTypes, undefined, formats.parsers);
  const view = createDataView(
    normalized,
    [...fields].map(name => {
      const declared = spec.data?.model?.find(field => field.name === name);
      const type =
        declared?.type ??
        (declared?.format !== undefined || rows.some(row => resolveFieldPath(row, name) != null)
          ? formats.fieldTypeMap.get(name)
          : undefined);

      return {
        name,
        ...(type === undefined ? {} : { type }),
        ...(declared?.order === undefined ? {} : { order: declared.order }),
      };
    }),
  );

  return { rows: view.rows, model: view.model };
};

/** 校验未绑定外部数据集的表格不得声明数据变换或执行配置 */
const assertTableDataScope = (spec: IRTable): void => {
  if (spec.data === undefined && (spec.transform !== undefined || spec.dataExecution !== undefined))
    throw new RetikzTableError('Table transform/dataExecution requires a bound dataset');
};

/** 在同步路径中校验并执行内置数据格式解析与数据变换 */
const resolveTableDataImpl = (
  spec: IRTable,
  datasets: ExternalDatasets,
  options: TableDataOptions = {},
): DataTransformResult | undefined => {
  assertTableDataScope(spec);
  const fieldOrderRegistry = resolveFieldOrderRegistry(options.fieldOrderDefinitions);
  assertFieldOrders(spec.data?.model, fieldOrderRegistry);
  if (spec.data === undefined) return undefined;
  if (!spec.transform?.length) {
    if (spec.data.model?.some(field => field.format !== undefined)) {
      if (!Object.hasOwn(datasets, spec.data.reference))
        throw new RetikzTableError(`Table dataset "${spec.data.reference}" not found`);
      return tableRowsResult(spec, datasets[spec.data.reference], options);
    }
    if (spec.data.model?.some(field => field.order !== undefined)) {
      if (!Object.hasOwn(datasets, spec.data.reference))
        throw new RetikzTableError(`Table dataset "${spec.data.reference}" not found`);
      tableRowsResult(spec, datasets[spec.data.reference], options);
    }
    return undefined;
  }

  for (const declaration of spec.transform) {
    if (resolveDataExecution(undefined, spec.dataExecution, declaration.dataExecution).mode !== 'builtin')
      throw new RetikzTableError('Table external/hybrid transforms require async processing');
  }

  if (!Object.hasOwn(datasets, spec.data.reference))
    throw new RetikzTableError(`Table dataset "${spec.data.reference}" not found`);

  const result = tableRowsResult(spec, datasets[spec.data.reference], options);
  const { transformRegistry, context } = tableDataRegistries(options);
  const completeContext = {
    ...context,
    transformImplementationRegistry: resolveTransformImplementationRegistry(
      transformRegistry,
      options.transformImplementations,
    ),
    statisticsReducerImplementationRegistry: resolveStatisticsReducerImplementationRegistry(
      context.statisticsReducerRegistry,
      options.statisticsReducerImplementations,
    ),
    rowSelectorImplementationRegistry: resolveRowSelectorImplementationRegistry(
      context.rowSelectorRegistry,
      options.rowSelectorImplementations,
    ),
    regressionImplementationRegistry: resolveRegressionImplementationRegistry(
      context.regressionRegistry,
      options.regressionImplementations,
    ),
  };
  const view = applyTransformsToDataView(
    createDataView(result.rows, result.model),
    spec.transform.map(declaration => declaration.operation),
    { registry: transformRegistry, context: completeContext },
  ).dataView;

  return { rows: view.rows, model: view.model };
};

/** 预检全部异步数据准备阶段并返回单次执行句柄 */
const prepareTableDataImpl = async <TSource = never>(
  spec: IRTable,
  request: TableDataPreparationOptions<TSource>,
  options: TableDataOptions = {},
): Promise<TableDataPreparation> => {
  assertTableDataScope(spec);
  const fieldOrderRegistry = resolveFieldOrderRegistry(options.fieldOrderDefinitions);
  assertFieldOrders(spec.data?.model, fieldOrderRegistry);
  let consumed = false;

  const once = (): void => {
    if (consumed) throw new RetikzTableError('Table data preparation can execute only once');
    consumed = true;
  };

  if (spec.data === undefined)
    return {
      execute: () => {
        once();
        return Promise.resolve(undefined);
      },
    };

  request.signal?.throwIfAborted();
  const reference = spec.data.reference;
  if (!Object.hasOwn(request.dataBindings, reference))
    throw new RetikzTableError(`Table data binding "${reference}" not found`);

  const binding = request.dataBindings[reference];
  let input: InputDataTransformStage<TSource>;
  if (binding.kind === 'rows') input = { kind: 'result', result: tableRowsResult(spec, binding.rows, options) };
  else {
    if (spec.data.model?.some(field => field.format !== undefined))
      throw new RetikzTableError('Table canonical result/source cannot use source formats');
    if (binding.kind === 'source') {
      if (spec.data.model === undefined)
        throw new RetikzTableError('Table native source requires an explicit complete data.model');
      input = { kind: 'source', source: binding.source, model: spec.data.model };
    } else {
      if (spec.data.model !== undefined) assertDataTransformModel(spec.data.model, binding.result.model);
      assertDataTransformResult(binding.result.model, binding.result);
      const rows = binding.result.rows.map(copyRowWithoutSourceIndices);
      input = {
        kind: 'result',
        result: {
          rows,
          model: binding.result.model,
          ...(binding.result.lineage === undefined ? {} : { lineage: binding.result.lineage }),
        },
      };
    }
  }

  assertFieldOrders(describeDataTransformInput(input).model, fieldOrderRegistry);

  if (binding.kind === 'rows' && !spec.transform?.length && input.kind === 'result') {
    const result = input.result;
    return {
      execute: () => {
        once();
        request.signal?.throwIfAborted();
        const prepared = spec.data?.model === undefined ? { ...result, sourceFieldLookup: 'infer' as const } : result;
        if (request.lineage === undefined) return Promise.resolve(prepared);
        const recorder = createDataLineageRecorder(request.lineage);
        recorder.recordSource(result.rows);
        request.signal?.throwIfAborted();
        return Promise.resolve({ ...prepared, lineage: { events: recorder.events } });
      },
    };
  }

  const { transformRegistry, context } = tableDataRegistries(options);
  const descriptor = describeDataTransformInput(input);
  const resolution = resolveDataTransforms(spec.transform ?? [], descriptor.model, { transformRegistry, ...context });
  for (const stage of resolution.stages) assertFieldOrders(stage.outputModel, fieldOrderRegistry);
  const executor = request.dataTransformExecutor ?? createDataTransformExecutor<TSource>(options);
  const preparation = await executor.prepare(descriptor, resolution, {
    dataExecution: spec.dataExecution,
    signal: request.signal,
    lineage: request.lineage,
  });
  if (preparation.kind === 'unsupported')
    throw new RetikzTableError(
      `Table data preparation: ${preparation.diagnostics.map(diagnostic => diagnostic.message).join('; ')}`,
    );

  return {
    execute: async () => {
      once();
      const result = await preparation.bind(input).execute();
      assertFieldOrders(result.model, fieldOrderRegistry);
      return result;
    },
  };
};

/** 包装数据与外部执行异常为带表格数据作用域的 `RetikzTableError` */
const tableDataError = (spec: IRTable, cause: unknown): RetikzTableError =>
  cause instanceof RetikzTableError
    ? cause
    : new RetikzTableError(
        `Table data "${spec.data?.reference ?? spec.id ?? 'unbound'}": ${cause instanceof Error ? cause.message : String(cause)}`,
        { cause },
      );

/**
 * 同步解析表格所需的外部数据格式与内置数据变换
 *
 * @param spec 顶层表格组合 IR
 * @param datasets 按数据集引用名索引的外部行数据集
 * @param options 数据格式、顺序、变换语义定义及同步计算实现
 * @returns 已规范化的数据结果；表格未绑定数据，或仅使用原始数据且无需格式解析与变换时返回 `undefined`
 * @throws {RetikzTableError} 当数据集缺失、未绑定数据却声明变换、包含需异步执行的外部/混合变换或数据校验失败时抛出
 */
export const resolveTableData = (
  spec: IRTable,
  datasets: ExternalDatasets,
  options: TableDataOptions = {},
): DataTransformResult | undefined => {
  try {
    return resolveTableDataImpl(spec, datasets, options);
  } catch (cause) {
    throw tableDataError(spec, cause);
  }
};

/**
 * 预检表格异步数据准备流程并返回单次执行句柄
 *
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源，默认为 `never`
 * @param spec 顶层表格组合 IR
 * @param request 包含数据绑定、可选变换执行器、取消信号与血缘选项的准备请求
 * @param options 数据格式、顺序、变换语义定义及同步计算实现
 * @returns 完成预检的单次执行句柄；其 `execute()` 仅允许调用一次
 * @throws {RetikzTableError} 当数据绑定缺失、模型与绑定冲突、执行器不支持或请求被取消时抛出
 */
export const prepareTableData = async <TSource = never>(
  spec: IRTable,
  request: TableDataPreparationOptions<TSource>,
  options: TableDataOptions = {},
): Promise<TableDataPreparation> => {
  try {
    const preparation = await prepareTableDataImpl(spec, request, options);
    return {
      execute: async () => {
        try {
          return await preparation.execute();
        } catch (cause) {
          throw tableDataError(spec, cause);
        }
      },
    };
  } catch (cause) {
    throw tableDataError(spec, cause);
  }
};
