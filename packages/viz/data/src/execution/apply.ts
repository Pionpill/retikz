import { RetikzDataError } from '../error';
import type { DataView } from '../model';
import { createDataView } from '../model';
import type { AnySynchronousStatisticsReducerImplementation } from '../operators/reducer';
import { resolveStatisticsReducerImplementationRegistry } from '../operators/reducer';
import type { AnySynchronousRegressionImplementation } from '../operators/regression';
import { resolveRegressionImplementationRegistry, hasRegressionImplementations } from '../operators/regression';
import type { AnySynchronousRowSelectorImplementation } from '../operators/selector';
import { resolveRowSelectorImplementationRegistry } from '../operators/selector';
import type { DataLineageOptions, DataLineageRun } from '../provenance';
import {
  createDataLineageRecorder,
  readSourceIndex,
  readSourceIndices,
  resolveDataLineageOptions,
  tagSourceIndex,
  withGroupProvenance,
} from '../provenance';
import type { DataRecord } from '../shared';
import type {
  AnySynchronousTransformImplementation,
  AnyTransformDefinition,
  IRDataTransform,
  ParsedDataTransformDeclaration,
  TransformContext,
  TransformSemanticContext,
} from '../transform';
import {
  parseDataTransformDeclarations,
  resolveParsedDataTransforms,
  resolveTransformImplementationRegistry,
  resolveTransformRegistry,
} from '../transform';
import { ingestDataTransformResult } from './result';

/** 内置默认变换上下文，提供行来源读取与分组溯源工具 */
export const DEFAULT_TRANSFORM_CONTEXT: Readonly<TransformContext> = Object.freeze({
  readSourceIndex,
  readSourceIndices,
  groupProvenance: withGroupProvenance,
});

/** 同步执行数据变换时传入的选项，仅接受同步计算实现 */
export type ApplyTransformsOptions = Readonly<{
  /**
   * 为尚未带来源标记的输入行建立零基索引；已有来源标记始终保留
   * @default false
   */
  provenance?: boolean;
  /**
   * 为 `true` 时使用默认血缘配置，传对象时自定义配置；为 `false` 或省略时不记录执行事件
   * @default false
   */
  lineage?: boolean | DataLineageOptions;
  /** 本次变换使用的语义注册表 */
  registry?: ReadonlyMap<string, AnyTransformDefinition>;
  /** 显式注册的同步变换实现列表 */
  transformImplementations?: ReadonlyArray<AnySynchronousTransformImplementation>;
  /** 显式注册的同步统计归约实现列表 */
  statisticsReducerImplementations?: ReadonlyArray<AnySynchronousStatisticsReducerImplementation>;
  /** 显式注册的同步行选择实现列表 */
  rowSelectorImplementations?: ReadonlyArray<AnySynchronousRowSelectorImplementation>;
  /** 显式注册的同步回归拟合实现列表 */
  regressionImplementations?: ReadonlyArray<AnySynchronousRegressionImplementation>;
  /** 额外的溯源、统计注册表与计算上下文覆盖项 */
  context?: Partial<TransformContext>;
}>;

/** 同步行变换结果，数据行上保留来源标记，血缘事件单独返回 */
export type ApplyTransformsResult = Readonly<{
  /** 完成全部变换后的数据行数组 */
  rows: Array<DataRecord>;
  /** 显式启用 `lineage` 时记录的本次运行事件 */
  lineage?: DataLineageRun;
}>;

/** 同步数据视图变换结果 */
export type ApplyTransformsToDataViewResult = Readonly<{
  /** 完成全部变换后的完整数据视图 */
  dataView: DataView;
  /** 显式启用 `lineage` 时记录的本次运行事件 */
  lineage?: DataLineageRun;
}>;

/** 构建同步变换上下文并解析所有依赖的同步计算实现 */
const createSyncContext = (
  registry: ReadonlyMap<string, AnyTransformDefinition>,
  options: ApplyTransformsOptions,
): TransformContext => {
  const context = { ...DEFAULT_TRANSFORM_CONTEXT, ...options.context };
  return {
    ...context,
    transformImplementationRegistry:
      context.transformImplementationRegistry ??
      resolveTransformImplementationRegistry(registry, options.transformImplementations),
    statisticsReducerImplementationRegistry:
      context.statisticsReducerImplementationRegistry ??
      resolveStatisticsReducerImplementationRegistry(
        context.statisticsReducerRegistry,
        options.statisticsReducerImplementations,
      ),
    rowSelectorImplementationRegistry:
      context.rowSelectorImplementationRegistry ??
      resolveRowSelectorImplementationRegistry(context.rowSelectorRegistry, options.rowSelectorImplementations),
    regressionImplementationRegistry:
      context.regressionImplementationRegistry ??
      resolveRegressionImplementationRegistry(context.regressionRegistry, options.regressionImplementations),
  };
};

/** 预先校验全部阶段语义与同步实现，随后按顺序执行变换 */
const applyToView = (
  view: DataView,
  operations: Array<IRDataTransform>,
  options: ApplyTransformsOptions,
  parsedDeclarations?: ReadonlyArray<ParsedDataTransformDeclaration>,
): ApplyTransformsToDataViewResult => {
  const registry = options.registry ?? resolveTransformRegistry();
  const context = createSyncContext(registry, options);
  const inputModel = view.model;
  const resolution = resolveParsedDataTransforms(
    parsedDeclarations ??
      parseDataTransformDeclarations(
        operations.map(operation => ({ operation })),
        registry,
      ),
    inputModel,
    { ...context, transformRegistry: registry },
  );

  const implementations = resolution.stages.map(stage => {
    const implementation = context.transformImplementationRegistry?.get(stage.operation.kind);
    if (implementation === undefined || implementation.definition !== stage.definition)
      throw new RetikzDataError(`data: "${stage.operation.kind}" has no matching synchronous implementation`);

    for (const dependency of stage.dependencies) {
      if (
        dependency.type === 'regression' &&
        !hasRegressionImplementations(dependency, context.regressionImplementationRegistry ?? new Map(), 'sync')
      )
        throw new RetikzDataError('data: regression dependency has no matching synchronous implementation');
      const matched =
        dependency.type === 'reducer'
          ? context.statisticsReducerImplementationRegistry?.get(dependency.operation.kind)
          : dependency.type === 'selector'
            ? context.rowSelectorImplementationRegistry?.get(dependency.operation.kind)
            : context.regressionImplementationRegistry?.get(dependency.operation.kind);
      if (matched === undefined || matched.definition !== dependency.definition)
        throw new RetikzDataError(
          `data: ${dependency.type} "${dependency.operation.kind}" has no matching synchronous implementation`,
        );
    }

    return implementation;
  });

  const lineageOptions = resolveDataLineageOptions(options.lineage);
  const lineage = lineageOptions === undefined ? undefined : createDataLineageRecorder(lineageOptions);
  context.lineage = lineage;
  let rows = options.provenance === true ? tagSourceIndex(view.rows) : view.rows;
  lineage?.recordSource(rows);

  for (const [operationIndex, stage] of resolution.stages.entries()) {
    const previous = rows;

    try {
      rows = implementations[operationIndex].apply(rows, stage.operation as never, {
        ...context,
        regressionDependencies: stage.dependencies.filter(dependency => dependency.type === 'regression'),
      });
    } catch (cause) {
      throw new RetikzDataError(
        `data: transform at index ${operationIndex} failed${cause instanceof RetikzDataError ? `: ${cause.message}` : ''}`,
        { cause, operationIndex },
      );
    }

    const model = stage.outputModel;
    // ⚡无事件回调的末阶段由返回边界接入一次；中间阶段仍在消费前校验
    if (operationIndex < resolution.stages.length - 1 || lineage !== undefined)
      ingestDataTransformResult({ inputModel: model, stages: [] }, { rows, model });
    if (lineage === undefined) continue;

    const semantic: TransformSemanticContext = {
      ...context,
      model: operationIndex === 0 ? inputModel : resolution.stages[operationIndex - 1].outputModel,
    };
    const output = stage.definition.outputModel(stage.operation as never, semantic);
    lineage.recordTransformStep({
      operationIndex,
      operation: stage.operation,
      inputRows: previous,
      outputRows: rows,
      inputFields: stage.definition.inputFields?.(stage.operation as never, semantic) ?? [],
      outputFields: (output.kind === 'preserve' ? output.outputs : output.fields)
        .filter(
          field =>
            output.kind === 'preserve' ||
            field.type === undefined ||
            typeof field.type === 'string' ||
            field.type.from !== field.field,
        )
        .map(field => field.field),
    });
  }

  const dataView = ingestDataTransformResult(resolution, {
    rows,
    model: resolution.stages.at(-1)?.outputModel ?? inputModel,
  });

  return { dataView, ...(lineage === undefined ? {} : { lineage }) };
};

/**
 * 按声明顺序同步推进规范 DataView
 * @param view 已规范化的输入数据视图
 * @param transforms 按顺序执行的变换操作；省略时为空列表
 * @param options 语义注册表、同步计算实现与可选来源/事件记录
 * @returns 完整数据视图及可选执行事件
 * @throws {RetikzDataError} 语义解析、计算或结果校验失败
 */
export const applyTransformsToDataView = (
  view: DataView,
  transforms: Array<IRDataTransform> = [],
  options: ApplyTransformsOptions = {},
): ApplyTransformsToDataViewResult =>
  transforms.length === 0 && options.provenance !== true && !options.lineage
    ? { dataView: view }
    : applyToView(view, transforms, options);

/**
 * 同步对裸数据行数组执行一系列数据变换
 * @description 所有变换会在首个计算前完成完整语义预检，确认通过后按顺序执行一次
 * @param rows 已规范化的输入数据行数组
 * @param operations 按顺序执行的变换操作列表；省略时为空数组
 * @param options 语义注册表、同步计算实现及可选的来源追踪与血缘配置
 * @returns 变换后的数据行数组及可选血缘事件记录
 * @throws {RetikzDataError} 语义解析、缺少同步实现、计算失败或结果校验不通过
 * @example
 * ```ts
 * import { applyTransforms } from '@retikz/data';
 *
 * const { rows } = applyTransforms(
 *   [
 *     { city: '杭州', sales: 120 },
 *     { city: '上海', sales: 260 },
 *   ],
 *   [{ kind: 'sort', params: { field: 'sales', order: 'descending' } }],
 * );
 * ```
 */
export const applyTransforms = (
  rows: Array<DataRecord>,
  operations: Array<IRDataTransform> = [],
  options: ApplyTransformsOptions = {},
): ApplyTransformsResult => {
  // 无元数据的裸行输入仅依据实际标量值推断字段模型
  const describeRows = (inputRows: Array<DataRecord>, fields: ReadonlyArray<string> = []): DataView => {
    const names = new Set(fields);
    for (const row of inputRows) for (const key of Object.keys(row)) names.add(key);
    return createDataView(
      inputRows,
      [...names].map(name => ({ name })),
    );
  };

  // 为裸行调用收集变换显式引用的输入字段，补齐未知类型槽位
  const collectRowInputFields = (
    declarations: ReadonlyArray<ParsedDataTransformDeclaration>,
    transformOptions: ApplyTransformsOptions,
  ): Array<string> => {
    const context: TransformSemanticContext = { ...transformOptions.context, model: [] };
    const fields = new Set<string>();

    for (const { declaration, definition } of declarations) {
      for (const field of definition.inputFields?.(declaration.operation as never, context) ?? []) fields.add(field);
    }

    return [...fields];
  };

  if (operations.length === 0 && options.provenance !== true && !options.lineage) return { rows };

  const parsed = parseDataTransformDeclarations(
    operations.map(operation => ({ operation })),
    options.registry ?? resolveTransformRegistry(),
  );
  const fields = collectRowInputFields(parsed, options);

  const result = applyToView(describeRows(rows, fields), operations, options, parsed);
  return { rows: result.dataView.rows, ...(result.lineage === undefined ? {} : { lineage: result.lineage }) };
};
