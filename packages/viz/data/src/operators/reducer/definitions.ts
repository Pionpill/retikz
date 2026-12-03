import { FieldMeasurementType } from '../../model';
import type { ExternalRow } from '../../shared';
import { freezeDefinitions } from '../../shared';
import {
  finiteExtentOf,
  finiteFieldValuesOf,
  meanOf,
  calculateMedian,
  quantileBandStatsOf,
  calculateQuantile,
  calculateSortedQuantile,
  spreadFactorOf,
  valuesWithin,
} from '../statistics';
import type { AnyStatisticsReducerDefinition, AnySynchronousStatisticsReducerImplementation } from './contract';
import { defineStatisticsReducer, defineStatisticsReducerImplementation } from './contract';
import { BUILTIN_REDUCER_OPERATION_SCHEMAS } from './schema';

/** count reducer definition：统计组内行数，不读取源字段 */
const countReducerDefinition = defineStatisticsReducer({
  schema: BUILTIN_REDUCER_OPERATION_SCHEMAS.Count,
  outputs: operation => [{ field: operation.as, type: FieldMeasurementType.Continuous }],
});

/** 与 countReducerDefinition 共享语义的内置计算 */
const countReducerImplementation = defineStatisticsReducerImplementation({
  definition: countReducerDefinition,
  reduce: (rows, operation) => ({ [operation.as]: rows.length }),
});

/** sum reducer definition：读取一个数值字段并输出有限值之和 */
const sumReducerDefinition = defineStatisticsReducer({
  schema: BUILTIN_REDUCER_OPERATION_SCHEMAS.Sum,
  inputFields: operation => [operation.field],
  outputs: operation => [{ field: operation.as, type: FieldMeasurementType.Continuous }],
});

/** 与 sumReducerDefinition 共享语义的内置计算 */
const sumReducerImplementation = defineStatisticsReducerImplementation({
  definition: sumReducerDefinition,
  reduce: (rows, operation) => ({
    [operation.as]: finiteFieldValuesOf(rows, operation.field).reduce((sum, value) => sum + value, 0),
  }),
});

/** mean reducer definition：读取一个数值字段并输出有限值平均数 */
const meanReducerDefinition = defineStatisticsReducer({
  schema: BUILTIN_REDUCER_OPERATION_SCHEMAS.Mean,
  inputFields: operation => [operation.field],
  outputs: operation => [{ field: operation.as, type: FieldMeasurementType.Continuous }],
});

/** 与 meanReducerDefinition 共享语义的内置计算 */
const meanReducerImplementation = defineStatisticsReducerImplementation({
  definition: meanReducerDefinition,
  reduce: (rows, operation) => {
    const values = finiteFieldValuesOf(rows, operation.field);
    return { [operation.as]: meanOf(values) };
  },
});

/** median reducer definition：读取一个数值字段并输出有限值中位数 */
const medianReducerDefinition = defineStatisticsReducer({
  schema: BUILTIN_REDUCER_OPERATION_SCHEMAS.Median,
  inputFields: operation => [operation.field],
  outputs: operation => [{ field: operation.as, type: FieldMeasurementType.Continuous }],
});

/** 与 medianReducerDefinition 共享语义的内置计算 */
const medianReducerImplementation = defineStatisticsReducerImplementation({
  definition: medianReducerDefinition,
  reduce: (rows, operation) => ({ [operation.as]: calculateMedian(finiteFieldValuesOf(rows, operation.field)) }),
});

/** min reducer definition：读取一个数值字段并输出有限值最小值 */
const minReducerDefinition = defineStatisticsReducer({
  schema: BUILTIN_REDUCER_OPERATION_SCHEMAS.Min,
  inputFields: operation => [operation.field],
  outputs: operation => [{ field: operation.as, type: FieldMeasurementType.Continuous }],
});

/** 与 minReducerDefinition 共享语义的内置计算 */
const minReducerImplementation = defineStatisticsReducerImplementation({
  definition: minReducerDefinition,
  reduce: (rows, operation) => {
    const values = finiteFieldValuesOf(rows, operation.field);
    return { [operation.as]: finiteExtentOf(values).min };
  },
});

/** max reducer definition：读取一个数值字段并输出有限值最大值 */
const maxReducerDefinition = defineStatisticsReducer({
  schema: BUILTIN_REDUCER_OPERATION_SCHEMAS.Max,
  inputFields: operation => [operation.field],
  outputs: operation => [{ field: operation.as, type: FieldMeasurementType.Continuous }],
});

/** 与 maxReducerDefinition 共享语义的内置计算 */
const maxReducerImplementation = defineStatisticsReducerImplementation({
  definition: maxReducerDefinition,
  reduce: (rows, operation) => {
    const values = finiteFieldValuesOf(rows, operation.field);
    return { [operation.as]: finiteExtentOf(values).max };
  },
});

/** extent reducer definition：读取一个数值字段并输出有限值最小值和最大值字段 */
const extentReducerDefinition = defineStatisticsReducer({
  schema: BUILTIN_REDUCER_OPERATION_SCHEMAS.Extent,
  inputFields: operation => [operation.field],
  outputs: operation => [
    { field: operation.as.min, type: FieldMeasurementType.Continuous },
    { field: operation.as.max, type: FieldMeasurementType.Continuous },
  ],
});

/** 与 extentReducerDefinition 共享语义的内置计算 */
const extentReducerImplementation = defineStatisticsReducerImplementation({
  definition: extentReducerDefinition,
  reduce: (rows, operation) => {
    const values = finiteFieldValuesOf(rows, operation.field);
    const { min, max } = finiteExtentOf(values);
    return { [operation.as.min]: min, [operation.as.max]: max };
  },
});

/** quantile reducer definition：读取一个数值字段并输出单个分位点 */
const quantileReducerDefinition = defineStatisticsReducer({
  schema: BUILTIN_REDUCER_OPERATION_SCHEMAS.Quantile,
  inputFields: operation => [operation.field],
  outputs: operation => [{ field: operation.as, type: FieldMeasurementType.Continuous }],
});

/** 与 quantileReducerDefinition 共享语义的内置计算 */
const quantileReducerImplementation = defineStatisticsReducerImplementation({
  definition: quantileReducerDefinition,
  reduce: (rows, operation) => ({
    [operation.as]: calculateQuantile(finiteFieldValuesOf(rows, operation.field), operation.p),
  }),
});

/** quantile-band reducer definition：读取一个数值字段并输出参数化分位区间及可选 whisker 字段 */
const quantileBandReducerDefinition = defineStatisticsReducer({
  schema: BUILTIN_REDUCER_OPERATION_SCHEMAS.QuantileBand,
  inputFields: operation => [operation.field],
  outputs: operation => {
    const fields: Array<string> = [
      operation.outputs.lower,
      operation.outputs.upper,
      ...(operation.outputs.points?.map(point => point.as) ?? []),
    ];

    for (const key of [
      'spread',
      'lowerFence',
      'upperFence',
      'whiskerMin',
      'whiskerMax',
      'min',
      'max',
      'count',
    ] as const) {
      const field = operation.outputs[key];
      if (field !== undefined) fields.push(field);
    }

    return fields.map(field => ({ field, type: FieldMeasurementType.Continuous }));
  },
});

/** 与 quantileBandReducerDefinition 共享语义的内置计算 */
const quantileBandReducerImplementation = defineStatisticsReducerImplementation({
  definition: quantileBandReducerDefinition,
  reduce: (rows, operation) => {
    const stats = quantileBandStatsOf(rows, operation.field, operation.lowerP, operation.upperP);
    const out: ExternalRow = {
      [operation.outputs.lower]: stats.lower,
      [operation.outputs.upper]: stats.upper,
    };

    for (const point of operation.outputs.points ?? [])
      out[point.as] = calculateSortedQuantile(stats.sortedValues, point.p);
    if (operation.outputs.spread !== undefined) out[operation.outputs.spread] = stats.spread;
    if (operation.outputs.min !== undefined) out[operation.outputs.min] = stats.min;
    if (operation.outputs.max !== undefined) out[operation.outputs.max] = stats.max;
    if (operation.outputs.count !== undefined) out[operation.outputs.count] = stats.count;

    if (operation.whisker?.kind === 'minMax') {
      if (operation.outputs.whiskerMin !== undefined) out[operation.outputs.whiskerMin] = stats.min;
      if (operation.outputs.whiskerMax !== undefined) out[operation.outputs.whiskerMax] = stats.max;
    }

    if (operation.whisker?.kind === 'spread') {
      const factor = spreadFactorOf(operation.whisker.factor);
      const lowerFence = stats.lower - factor * stats.spread;
      const upperFence = stats.upper + factor * stats.spread;
      if (operation.outputs.lowerFence !== undefined) out[operation.outputs.lowerFence] = lowerFence;
      if (operation.outputs.upperFence !== undefined) out[operation.outputs.upperFence] = upperFence;
      if (operation.outputs.whiskerMin !== undefined || operation.outputs.whiskerMax !== undefined) {
        const insideFence = valuesWithin(stats.sortedValues, lowerFence, upperFence);
        const whiskerExtent = finiteExtentOf(insideFence);
        if (operation.outputs.whiskerMin !== undefined) out[operation.outputs.whiskerMin] = whiskerExtent.min;
        if (operation.outputs.whiskerMax !== undefined) out[operation.outputs.whiskerMax] = whiskerExtent.max;
      }
    }

    return out;
  },
});

/** 内置统计 reducer 定义集合；内置与自定义 reducer 共享同一 registry 分派流程 */
export const BUILTIN_STATISTICS_REDUCERS: ReadonlyArray<AnyStatisticsReducerDefinition> = freezeDefinitions([
  countReducerDefinition,
  sumReducerDefinition,
  meanReducerDefinition,
  medianReducerDefinition,
  minReducerDefinition,
  maxReducerDefinition,
  extentReducerDefinition,
  quantileReducerDefinition,
  quantileBandReducerDefinition,
]);

/** 内置同步计算集合；与语义 registry 分离 */
export const BUILTIN_STATISTICS_REDUCER_IMPLEMENTATIONS: ReadonlyArray<AnySynchronousStatisticsReducerImplementation> =
  freezeDefinitions([
    countReducerImplementation,
    sumReducerImplementation,
    meanReducerImplementation,
    medianReducerImplementation,
    minReducerImplementation,
    maxReducerImplementation,
    extentReducerImplementation,
    quantileReducerImplementation,
    quantileBandReducerImplementation,
  ]);
