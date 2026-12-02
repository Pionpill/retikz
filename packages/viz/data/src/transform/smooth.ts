import { isFiniteNumber } from '@retikz/math';

import { RetikzDataError } from '../error';
import { resolveFieldPath } from '../model';
import type {
  AnySynchronousRegressionImplementation,
  IRRegressionMethod,
  RegressionFitOptions,
  RegressionModel,
  RegressionPair,
} from '../operators/regression';
import {
  BuiltinRegressionMethod,
  resolveRegression,
  resolvePreparedRegression,
  resolveRegressionImplementationRegistry,
} from '../operators/regression';
import type { ExternalRow } from '../shared';
import type { DataComputation } from '../shared';
import { computeDataValue, runDataComputation } from '../shared';
import type { TransformContext } from './contract';
import { groupRowsByFields, linearSamplesOf, prepareSampleProvenance } from './shared';
import type { IRDataSmoothTransform } from './types';

const DEFAULT_SMOOTH_SAMPLE_COUNT = 64;

type SmoothPair = {
  x: number;
  y: number;
};

const finitePairsOf = (rows: Array<ExternalRow>, xField: string, yField: string): Array<SmoothPair> => {
  const pairs: Array<SmoothPair> = [];

  for (const row of rows) {
    const x = resolveFieldPath(row, xField);
    const y = resolveFieldPath(row, yField);
    if (isFiniteNumber(x) && isFiniteNumber(y)) pairs.push({ x, y });
  }

  return pairs;
};

const sampleExtentOf = (operation: IRDataSmoothTransform, pairs: Array<SmoothPair>): [number, number] => {
  if (operation.params.extent !== undefined) return operation.params.extent;

  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;

  for (const pair of pairs) {
    min = Math.min(min, pair.x);
    max = Math.max(max, pair.x);
  }

  if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max) {
    throw new RetikzDataError('data: smooth inferred extent requires at least two distinct finite x values');
  }

  return [min, max];
};

const groupSummaryOf = (operation: IRDataSmoothTransform, values: ExternalRow): string =>
  operation.params.groupBy === undefined
    ? 'ungrouped rows'
    : operation.params.groupBy.map(field => `${field}=${JSON.stringify(values[field])}`).join(', ');

const smoothMethodOf = (operation: IRDataSmoothTransform): IRRegressionMethod =>
  operation.params.method ?? { kind: BuiltinRegressionMethod.Linear };

/** 返回 smooth transform 读取的源字段 */
export const smoothInputFields = (operation: IRDataSmoothTransform): Array<string> => [
  operation.params.x,
  operation.params.y,
  ...(operation.params.groupBy ?? []),
];

/** smooth：按 method 拟合回归模型，每组输出 sampleCount 个预测点 */
export function* computeSmooth(
  rows: Array<ExternalRow>,
  operation: IRDataSmoothTransform,
  context: TransformContext,
  regression: {
    fit: (pairs: Array<RegressionPair>, options?: RegressionFitOptions) => RegressionModel | Promise<RegressionModel>;
    validateExtent: (extent: [number, number]) => void;
  },
): DataComputation<Array<ExternalRow>> {
  const method = smoothMethodOf(operation);
  const output: Array<ExternalRow> = [];

  for (const group of groupRowsByFields(rows, operation.params.groupBy)) {
    try {
      const pairs = finitePairsOf(group.rows, operation.params.x, operation.params.y);
      const extent = sampleExtentOf(operation, pairs);
      const model = yield* computeDataValue(() => regression.fit(pairs, { extent }));
      const sampleCount = operation.params.sampleCount ?? DEFAULT_SMOOTH_SAMPLE_COUNT;
      const attachSource = prepareSampleProvenance(group.rows, context);
      const predictions = linearSamplesOf(extent, sampleCount).map(x =>
        attachSource({
          ...group.values,
          [operation.params.xAs]: x,
          [operation.params.yAs]: model.predict(x),
        }),
      );
      output.push(...predictions);
    } catch (cause) {
      const reason = cause instanceof RetikzDataError ? `: ${cause.message}` : '';
      throw new RetikzDataError(
        `data: smooth transform ${method.kind} regression failed for group ${groupSummaryOf(operation, group.values)}${reason}`,
        { cause },
      );
    }
  }

  return output;
}

/** 同步拟合入口，使用与异步路径相同的分组与采样算法 */
export const applySmooth = (
  rows: Array<ExternalRow>,
  operation: IRDataSmoothTransform,
  context: TransformContext,
): Array<ExternalRow> =>
  runDataComputation(
    computeSmooth(
      rows,
      operation,
      context,
      context.regressionDependencies?.[0] === undefined
        ? resolveRegression(
            smoothMethodOf(operation),
            context.regressionRegistry,
            context.regressionImplementationRegistry,
          )
        : resolvePreparedRegression(
            context.regressionDependencies[0],
            context.regressionImplementationRegistry ??
              resolveRegressionImplementationRegistry<AnySynchronousRegressionImplementation>(
                context.regressionRegistry,
              ),
          ),
    ),
  );
