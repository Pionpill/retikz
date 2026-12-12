import { RetikzDataError } from '../error';
import { FieldMeasurementType } from '../model';
import type { RegressionFitOptions, RegressionModel, RegressionPair } from '../operators/regression';
import { resolveRegressionDependency } from '../operators/regression';
import { freezeDefinitions, resolveImplementationRegistry, runDataComputationAsync } from '../shared';
import { JitterAxis } from './constants';
import type {
  AnySynchronousTransformImplementation,
  AnyTransformDefinition,
  AnyTransformImplementation,
  DataTransformOutputDescriptor,
  TransformSemanticContext,
} from './contract';
import {
  DataTransformBindingClass,
  DataTransformFieldEffect,
  DataTransformPhase,
  defineTransform,
  defineTransformImplementation,
  extractTransformKind,
} from './contract';
import { applyDensity, densityInputFields } from './density';
import type { GroupComputation } from './group';
import {
  applyAnnotate,
  applyBin,
  applyRelate,
  applySelect,
  applySummarize,
  assertReducerMetrics,
  binMetricOperations,
  binOutputFields,
  computeAnnotate,
  computeBin,
  computeRelate,
  computeSelect,
  computeSummarize,
  relationEndpointOutputField,
} from './group';
import {
  DEFAULT_DERIVE_END_FIELD,
  DEFAULT_DERIVE_START_FIELD,
  DEFAULT_END_FIELD,
  DEFAULT_JITTER_X_FIELD,
  DEFAULT_JITTER_Y_FIELD,
  DEFAULT_START_FIELD,
  applyDeriveInterval,
  applyJitter,
  applyNormalize,
  applySort,
  applyStack,
} from './row';
import {
  AnnotateParamsSchema,
  BinParamsSchema,
  DensityParamsSchema,
  DeriveIntervalParamsSchema,
  JitterParamsSchema,
  NormalizeParamsSchema,
  RelateParamsSchema,
  SelectParamsSchema,
  SmoothParamsSchema,
  SortParamsSchema,
  StackParamsSchema,
  SummarizeParamsSchema,
} from './schema';
import { applySmooth, computeSmooth, smoothInputFields } from './smooth';
import {
  resolvePlannedReducer,
  resolvePlannedSelector,
  plannedReducerFields,
  plannedSelectorFields,
  plannedReducerOutputs,
} from './statistic-plan';
import type { IRDataBinTransform } from './types';

/** 内置 sort transform definition；读取排序与分组字段，组内稳定重排输入行 */
const sortTransformDefinition = defineTransform({
  kind: 'sort',
  paramsSchema: SortParamsSchema,
  inputFields: operation => [operation.params.field, ...(operation.params.groupBy ?? [])],
  outputModel: () => ({ kind: 'preserve', outputs: [] }),
  schedule: {
    phase: DataTransformPhase.RowOrder,
    bindingClass: DataTransformBindingClass.Order,
    fieldEffect: DataTransformFieldEffect.Reorder,
  },
});

/** 与 sortTransformDefinition 共享语义的内置计算 */
const sortTransformImplementation = defineTransformImplementation({
  definition: sortTransformDefinition,
  apply: (rows, operation) => applySort(rows, operation),
});

/** 内置 summarize transform definition；声明 groupBy 与 reducer 输入字段，并输出 reducer 派生字段 */
const summarizeTransformDefinition = defineTransform({
  kind: 'summarize',
  paramsSchema: SummarizeParamsSchema,
  validate: (operation, context) =>
    assertReducerMetrics(operation.params.metrics, context, {
      reservedFields: new Set(operation.params.groupBy ?? []),
      reservedLabel: 'a groupBy field',
    }),
  dependencies: (operation, context) => operation.params.metrics.map(metric => resolvePlannedReducer(metric, context)),
  inputFields: (operation, context) => [
    ...(operation.params.groupBy ?? []),
    ...operation.params.metrics.flatMap(metric => plannedReducerFields(metric, context)),
  ],
  outputModel: (operation, context) => {
    const outputs = operation.params.metrics.flatMap(metric => plannedReducerOutputs(metric, context));
    return {
      kind: 'replace',
      fields: [
        ...(operation.params.groupBy ?? []).map(field => ({ field, type: { from: field } as const })),
        ...outputs,
      ],
    };
  },
});

/** 与 summarizeTransformDefinition 共享语义的内置计算 */
const summarizeTransformImplementation = defineTransformImplementation({
  definition: summarizeTransformDefinition,
  apply: (rows, operation, context) => applySummarize(rows, operation, context),
});

/** 内置 select transform definition；声明 groupBy 与 selector 输入字段，并可输出 rankAs 字段 */
const selectTransformDefinition = defineTransform({
  kind: 'select',
  paramsSchema: SelectParamsSchema,
  dependencies: (operation, context) => [resolvePlannedSelector(operation.params.selector, context)],
  inputFields: (operation, context) => [
    ...(operation.params.groupBy ?? []),
    ...plannedSelectorFields(operation.params.selector, context),
  ],
  outputModel: operation => ({
    kind: 'preserve',
    outputs:
      operation.params.rankAs === undefined
        ? []
        : [{ field: operation.params.rankAs, type: FieldMeasurementType.Continuous }],
  }),
});

/** 与 selectTransformDefinition 共享语义的内置计算 */
const selectTransformImplementation = defineTransformImplementation({
  definition: selectTransformDefinition,
  apply: (rows, operation, context) => applySelect(rows, operation, context),
});

/** 内置 annotate transform definition；声明 groupBy、reducer、selector 输入字段，并输出全部回填字段 */
const annotateTransformDefinition = defineTransform({
  kind: 'annotate',
  paramsSchema: AnnotateParamsSchema,
  validate: (operation, context) =>
    assertReducerMetrics(operation.params.metrics ?? [], context, {
      reservedFields: new Set((operation.params.selectors ?? []).map(selector => selector.as)),
      reservedLabel: 'an annotate selector output field',
    }),
  dependencies: (operation, context) => [
    ...(operation.params.metrics ?? []).map(metric => resolvePlannedReducer(metric, context)),
    ...(operation.params.selectors ?? []).map(annotation => resolvePlannedSelector(annotation.selector, context)),
  ],
  inputFields: (operation, context) => [
    ...(operation.params.groupBy ?? []),
    ...(operation.params.metrics ?? []).flatMap(metric => plannedReducerFields(metric, context)),
    ...(operation.params.selectors ?? []).flatMap(selector => plannedSelectorFields(selector.selector, context)),
  ],
  outputModel: (operation, context) => ({
    kind: 'preserve',
    outputs: [
      ...(operation.params.metrics ?? []).flatMap(metric => plannedReducerOutputs(metric, context)),
      ...(operation.params.selectors ?? []).map(annotation => {
        const selector = annotation.selector;
        return {
          field: annotation.as,
          type: 'by' in selector ? ({ from: selector.by } as const) : FieldMeasurementType.Continuous,
        };
      }),
    ],
  }),
});

/** 与 annotateTransformDefinition 共享语义的内置计算 */
const annotateTransformImplementation = defineTransformImplementation({
  definition: annotateTransformDefinition,
  apply: (rows, operation, context) => applyAnnotate(rows, operation, context),
});

const stackTransformDefinition = defineTransform({
  kind: 'stack',
  paramsSchema: StackParamsSchema,
  inputFields: operation => [
    operation.params.y,
    ...(operation.params.x !== undefined ? [operation.params.x] : []),
    ...(operation.params.groupBy !== undefined ? [operation.params.groupBy] : []),
  ],
  outputModel: operation => ({
    kind: 'preserve',
    outputs: [
      { field: operation.params.startField ?? DEFAULT_START_FIELD, type: FieldMeasurementType.Continuous },
      { field: operation.params.endField ?? DEFAULT_END_FIELD, type: FieldMeasurementType.Continuous },
    ],
  }),
  schedule: {
    phase: DataTransformPhase.CumulativeDerive,
    bindingClass: DataTransformBindingClass.Field,
    fieldEffect: DataTransformFieldEffect.Preserve,
  },
});

/** 与 stackTransformDefinition 共享语义的内置计算 */
const stackTransformImplementation = defineTransformImplementation({
  definition: stackTransformDefinition,
  apply: (rows, operation) => applyStack(rows, operation),
});

const binOutputModel = (operation: IRDataBinTransform, context: TransformSemanticContext) => {
  const metrics = binMetricOperations(operation);
  const metricDescriptors = metrics.flatMap(metric => plannedReducerOutputs(metric, context));
  const output = binOutputFields(operation);
  const fields: Array<DataTransformOutputDescriptor> = [
    ...(operation.params.groupBy ?? []).map(field => ({ field, type: { from: field } as const })),
    { field: operation.params.field, type: { from: operation.params.field } },
    { field: output.startField, type: FieldMeasurementType.Continuous },
    { field: output.endField, type: FieldMeasurementType.Continuous },
    ...metricDescriptors,
  ];

  return { kind: 'replace' as const, fields };
};

const binTransformDefinition = defineTransform({
  kind: 'bin',
  paramsSchema: BinParamsSchema,
  validate: (operation, context) => {
    const groupFields = new Set(operation.params.groupBy ?? []);
    for (const metric of binMetricOperations(operation)) {
      for (const { field } of plannedReducerOutputs(metric, context)) {
        if (groupFields.has(field))
          throw new RetikzDataError(`data: reducer output field "${field}" must not collide with a groupBy field`);
      }
    }
  },
  dependencies: (operation, context) =>
    binMetricOperations(operation).map(metric => resolvePlannedReducer(metric, context)),
  inputFields: (operation, context) => [
    operation.params.field,
    ...(operation.params.groupBy ?? []),
    ...binMetricOperations(operation).flatMap(metric => plannedReducerFields(metric, context)),
  ],
  outputModel: binOutputModel,
  schedule: {
    phase: DataTransformPhase.RowShape,
    bindingClass: DataTransformBindingClass.Field,
    fieldEffect: DataTransformFieldEffect.Replace,
  },
});

/** 与 binTransformDefinition 共享语义的内置计算 */
const binTransformImplementation = defineTransformImplementation({
  definition: binTransformDefinition,
  apply: (rows, operation, context) => applyBin(rows, operation, context),
});

const normalizeTransformDefinition = defineTransform({
  kind: 'normalize',
  paramsSchema: NormalizeParamsSchema,
  inputFields: operation => [operation.params.field, ...(operation.params.groupBy ?? [])],
  outputModel: operation => ({
    kind: 'preserve',
    outputs: [{ field: operation.params.as ?? operation.params.field, type: FieldMeasurementType.Continuous }],
  }),
  schedule: {
    phase: DataTransformPhase.FieldDerive,
    bindingClass: DataTransformBindingClass.Field,
    fieldEffect: DataTransformFieldEffect.Preserve,
  },
});

/** 与 normalizeTransformDefinition 共享语义的内置计算 */
const normalizeTransformImplementation = defineTransformImplementation({
  definition: normalizeTransformDefinition,
  apply: (rows, operation) => applyNormalize(rows, operation),
});

const deriveIntervalTransformDefinition = defineTransform({
  kind: 'derive-interval',
  paramsSchema: DeriveIntervalParamsSchema,
  inputFields: operation =>
    [operation.params.from, operation.params.startFrom, operation.params.endFrom].filter(
      (field): field is string => field !== undefined,
    ),
  outputModel: operation => ({
    kind: 'preserve',
    outputs: [
      { field: operation.params.startField ?? DEFAULT_DERIVE_START_FIELD, type: FieldMeasurementType.Continuous },
      { field: operation.params.endField ?? DEFAULT_DERIVE_END_FIELD, type: FieldMeasurementType.Continuous },
    ],
  }),
  schedule: {
    phase: DataTransformPhase.CumulativeDerive,
    bindingClass: DataTransformBindingClass.Field,
    fieldEffect: DataTransformFieldEffect.Preserve,
  },
});

/** 与 deriveIntervalTransformDefinition 共享语义的内置计算 */
const deriveIntervalTransformImplementation = defineTransformImplementation({
  definition: deriveIntervalTransformDefinition,
  apply: (rows, operation) => applyDeriveInterval(rows, operation),
});

const relateTransformDefinition = defineTransform({
  kind: 'relate',
  paramsSchema: RelateParamsSchema,
  dependencies: (operation, context) => [
    resolvePlannedSelector(operation.params.source.selector, context),
    resolvePlannedSelector(operation.params.target.selector, context),
  ],
  inputFields: (operation, context) => [
    ...(operation.params.groupBy ?? []),
    ...plannedSelectorFields(operation.params.source.selector, context),
    ...plannedSelectorFields(operation.params.target.selector, context),
    ...Object.values(operation.params.source.fields),
    ...Object.values(operation.params.target.fields),
    ...(operation.params.measures ?? []).map(measure => measure.field),
  ],
  outputModel: operation => ({
    kind: 'replace',
    fields: [
      ...(operation.params.groupBy ?? []).map(field => ({ field, type: { from: field } }) as const),
      ...Object.entries(operation.params.source.fields).map(([field, sourceField]) => ({
        field: relationEndpointOutputField('source', field),
        type: { from: sourceField },
      })),
      ...Object.entries(operation.params.target.fields).map(([field, sourceField]) => ({
        field: relationEndpointOutputField('target', field),
        type: { from: sourceField },
      })),
      ...(operation.params.measures ?? []).flatMap(measure => [
        { field: measure.as, type: FieldMeasurementType.Continuous } as const,
        ...(measure.labelAs !== undefined
          ? [{ field: measure.labelAs, type: FieldMeasurementType.Categorical } as const]
          : []),
      ]),
    ],
  }),
});

/** 与 relateTransformDefinition 共享语义的内置计算 */
const relateTransformImplementation = defineTransformImplementation({
  definition: relateTransformDefinition,
  apply: (rows, operation, context) => applyRelate(rows, operation, context),
});

const jitterTransformDefinition = defineTransform({
  kind: 'jitter',
  paramsSchema: JitterParamsSchema,
  inputFields: operation => {
    const axis = operation.params.axis ?? JitterAxis.X;
    return [
      axis === JitterAxis.X || axis === JitterAxis.Both
        ? (operation.params.xField ?? DEFAULT_JITTER_X_FIELD)
        : undefined,
      axis === JitterAxis.Y || axis === JitterAxis.Both
        ? (operation.params.yField ?? DEFAULT_JITTER_Y_FIELD)
        : undefined,
    ].filter((field): field is string => field !== undefined);
  },
  outputModel: operation => {
    const axis = operation.params.axis ?? JitterAxis.X;
    const fields = [
      axis === JitterAxis.X || axis === JitterAxis.Both
        ? (operation.params.xField ?? DEFAULT_JITTER_X_FIELD)
        : undefined,
      axis === JitterAxis.Y || axis === JitterAxis.Both
        ? (operation.params.yField ?? DEFAULT_JITTER_Y_FIELD)
        : undefined,
    ].filter((field): field is string => field !== undefined);

    return {
      kind: 'preserve',
      outputs: fields.map(field => ({ field, type: { from: field } })),
    };
  },
  schedule: {
    phase: DataTransformPhase.FieldAdjust,
    bindingClass: DataTransformBindingClass.Field,
    fieldEffect: DataTransformFieldEffect.Preserve,
  },
});

/** 与 jitterTransformDefinition 共享语义的内置计算 */
const jitterTransformImplementation = defineTransformImplementation({
  definition: jitterTransformDefinition,
  apply: (rows, operation) => applyJitter(rows, operation),
});

const densityTransformDefinition = defineTransform({
  kind: 'density',
  paramsSchema: DensityParamsSchema,
  inputFields: operation => densityInputFields(operation),
  outputModel: operation => ({
    kind: 'replace',
    fields: [
      ...(operation.params.groupBy ?? []).map(field => ({ field, type: { from: field } }) as const),
      { field: operation.params.xAs, type: FieldMeasurementType.Continuous },
      { field: operation.params.densityAs, type: FieldMeasurementType.Continuous },
    ],
  }),
});

/** 与 densityTransformDefinition 共享语义的内置计算 */
const densityTransformImplementation = defineTransformImplementation({
  definition: densityTransformDefinition,
  apply: (rows, operation, context) => applyDensity(rows, operation, context),
});

const smoothTransformDefinition = defineTransform({
  kind: 'smooth',
  paramsSchema: SmoothParamsSchema,
  dependencies: (operation, context) => [
    resolveRegressionDependency(operation.params.method ?? { kind: 'linear' }, context.regressionRegistry),
  ],
  inputFields: operation => smoothInputFields(operation),
  outputModel: operation => ({
    kind: 'replace',
    fields: [
      ...(operation.params.groupBy ?? []).map(field => ({ field, type: { from: field } }) as const),
      { field: operation.params.xAs, type: FieldMeasurementType.Continuous },
      { field: operation.params.yAs, type: FieldMeasurementType.Continuous },
    ],
  }),
});

/** 与 smoothTransformDefinition 共享语义的内置计算 */
const smoothTransformImplementation = defineTransformImplementation({
  definition: smoothTransformDefinition,
  apply: (rows, operation, context) => applySmooth(rows, operation, context),
});

/** 内置 transform definition 列表；内置 transform 与自定义 transform 共享同一 registry 分派流程 */
export const BUILTIN_TRANSFORMS: ReadonlyArray<AnyTransformDefinition> = freezeDefinitions([
  sortTransformDefinition,
  summarizeTransformDefinition,
  selectTransformDefinition,
  annotateTransformDefinition,
  stackTransformDefinition,
  binTransformDefinition,
  normalizeTransformDefinition,
  deriveIntervalTransformDefinition,
  relateTransformDefinition,
  jitterTransformDefinition,
  densityTransformDefinition,
  smoothTransformDefinition,
]);

/** 默认 transform registry 的私有稳定索引；公开只读视图与每次 resolver 副本均从此生成 */
const BUILTIN_TRANSFORM_REGISTRY = new Map(
  BUILTIN_TRANSFORMS.map(def => [extractTransformKind(def.schema), def] as const),
);

/**
 * 构建数据变换定义注册表，合并内置与自定义定义并校验名称冲突
 * @param custom 自定义变换定义列表；省略时仅包含内置定义
 * @returns 每次调用独立创建的名称到定义映射
 * @throws {RetikzDataError} 变换名称重复或 schema 的 `kind` 字段不符合要求
 */
export const resolveTransformRegistry = (
  custom?: ReadonlyArray<AnyTransformDefinition>,
): Map<string, AnyTransformDefinition> => {
  const registry = new Map(BUILTIN_TRANSFORM_REGISTRY);

  for (const def of custom ?? []) {
    const kind = extractTransformKind(def.schema);
    if (registry.has(kind)) {
      throw new RetikzDataError(`data: duplicate transform registration: "${kind}"`);
    }

    registry.set(kind, def);
  }

  return registry;
};

/** 内置同步变换计算实现列表，与 `BUILTIN_TRANSFORMS` 语义定义一一对应 */
export const BUILTIN_TRANSFORM_IMPLEMENTATIONS: ReadonlyArray<AnySynchronousTransformImplementation> =
  freezeDefinitions([
    sortTransformImplementation,
    summarizeTransformImplementation,
    selectTransformImplementation,
    annotateTransformImplementation,
    stackTransformImplementation,
    binTransformImplementation,
    normalizeTransformImplementation,
    deriveIntervalTransformImplementation,
    relateTransformImplementation,
    jitterTransformImplementation,
    densityTransformImplementation,
    smoothTransformImplementation,
  ]);

/**
 * 基于给定的异步分组算子与回归引擎构造内置变换的异步计算实现列表
 * @param computation 供分组变换调用的归约与行选择异步执行器
 * @param regression 供平滑变换调用的回归拟合与预测域校验句柄
 * @returns 复用同一语义定义的内置变换实现列表
 */
export const createAsyncBuiltinTransformImplementations = (
  computation: GroupComputation,
  regression: {
    fit: (pairs: Array<RegressionPair>, options?: RegressionFitOptions) => RegressionModel | Promise<RegressionModel>;
    validateExtent: (extent: [number, number]) => void;
  },
): ReadonlyArray<AnyTransformImplementation> => [
  sortTransformImplementation,
  defineTransformImplementation({
    definition: summarizeTransformDefinition,
    apply: (rows, operation, context) =>
      runDataComputationAsync(computeSummarize(rows, operation, context, computation)),
  }),
  defineTransformImplementation({
    definition: selectTransformDefinition,
    apply: (rows, operation, context) => runDataComputationAsync(computeSelect(rows, operation, context, computation)),
  }),
  defineTransformImplementation({
    definition: annotateTransformDefinition,
    apply: (rows, operation, context) =>
      runDataComputationAsync(computeAnnotate(rows, operation, context, computation)),
  }),
  stackTransformImplementation,
  defineTransformImplementation({
    definition: binTransformDefinition,
    apply: (rows, operation, context) => runDataComputationAsync(computeBin(rows, operation, context, computation)),
  }),
  normalizeTransformImplementation,
  deriveIntervalTransformImplementation,
  defineTransformImplementation({
    definition: relateTransformDefinition,
    apply: (rows, operation, context) => runDataComputationAsync(computeRelate(rows, operation, context, computation)),
  }),
  jitterTransformImplementation,
  densityTransformImplementation,
  defineTransformImplementation({
    definition: smoothTransformDefinition,
    apply: (rows, operation, context) => runDataComputationAsync(computeSmooth(rows, operation, context, regression)),
  }),
];

/**
 * 构建数据变换计算实现注册表，校验每个实现与已注册语义定义一一对应
 * @template TImplementation 自定义变换实现类型，默认限定为同步实现
 * @param definitions 已注册的变换语义定义映射；省略时使用 `resolveTransformRegistry()`
 * @param custom 自定义变换计算实现列表；省略时仅包含内置实现
 * @returns 名称到计算实现的映射，保留同步或异步结果类型
 * @throws {RetikzDataError} 实现重复注册、对应定义未注册，或关联的语义定义对象不一致
 */
export const resolveTransformImplementationRegistry = <
  TImplementation extends AnyTransformImplementation = AnySynchronousTransformImplementation,
>(
  definitions: ReadonlyMap<string, AnyTransformDefinition> = resolveTransformRegistry(),
  custom: ReadonlyArray<TImplementation> = [],
): Map<string, TImplementation | AnySynchronousTransformImplementation> =>
  resolveImplementationRegistry(definitions, [...BUILTIN_TRANSFORM_IMPLEMENTATIONS, ...custom], extractTransformKind);
