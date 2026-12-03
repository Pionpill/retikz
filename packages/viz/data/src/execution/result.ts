import { RetikzDataError } from '../error';
import type { DataTransformModel, DataTransformResult, DataView } from '../model';
import { createDataView, prepareFieldReader } from '../model';
import { readSourceIndex, readSourceIndices } from '../provenance';
import type { DataTransformResolution } from '../transform';
import type { InputDataTransformStage } from './contract';

/** 检查完整模型和已证明字段类型，不重复应用源 parser */
export const assertDataTransformModel = (expected: DataTransformModel, actual: DataTransformModel): void => {
  const fieldsByName = new Map(actual.map(field => [field.name, field]));
  if (fieldsByName.size !== actual.length || actual.length !== expected.length)
    throw new RetikzDataError('data: result field model does not match the expected output');

  for (const field of expected) {
    const found = fieldsByName.get(field.name);
    if (
      found === undefined ||
      (field.type !== undefined && found.type !== field.type) ||
      JSON.stringify(found.order) !== JSON.stringify(field.order)
    ) {
      throw new RetikzDataError(`data: result model does not match field "${field.name}"`);
    }
  }
};

/** 检查规范结果的值域，未知和非标量字段不伪装测量类型 */
export const assertDataTransformResult = (expected: DataTransformModel, result: DataTransformResult): void => {
  assertDataTransformModel(expected, result.model);

  for (const field of result.model) {
    if (field.type === undefined) continue;

    const read = prepareFieldReader(field.name);
    for (const row of result.rows) {
      const value = read(row);
      if (value === undefined || (typeof value === 'number' && Number.isNaN(value))) continue;

      const valid =
        field.type === 'categorical'
          ? typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value))
          : typeof value === 'number' && Number.isFinite(value);
      if (!valid) throw new RetikzDataError(`data: result value does not match field "${field.name}"`);
    }
  }
};

/**
 * 接入规范结果的完整模型；空行仍保留未定字段与分类顺序
 * @param resolution 用于核对最终字段模型的语义计划
 * @param result 含规范值行和完整字段模型的计算结果
 * @returns 使用结果行与字段模型创建的数据视图，空行仍保留模型
 * @throws {RetikzDataError} 结果模型或已确定类型的字段值不符合预期
 */
export const ingestDataTransformResult = (
  resolution: DataTransformResolution,
  result: DataTransformResult,
): DataView => {
  const expected = resolution.stages.at(-1)?.outputModel ?? resolution.inputModel;
  assertDataTransformResult(expected, result);
  return createDataView(result.rows, result.model);
};

/** 取消终止请求，不被解释为 unsupported */
export const assertDataExecutionActive = (signal?: AbortSignal): void => {
  if (signal?.aborted) throw new RetikzDataError('data: execution cancelled', { cause: signal.reason });
};

/** 检查实际输入是否携带需要预检保障的行级或组级来源 */
export const hasDataProvenance = <TSource>(input: InputDataTransformStage<TSource>): boolean =>
  input.kind === 'result' &&
  input.result.rows.some(row => readSourceIndex(row) !== undefined || readSourceIndices(row) !== undefined);
