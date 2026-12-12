import { RetikzDataError } from '../error';
import type { FieldModel, DataTransformResult, DataView } from '../model';
import { createDataView, prepareFieldReader } from '../model';
import { readSourceIndex, readSourceIndices } from '../provenance';
import type { DataTransformResolution } from '../transform';
import type { InputDataTransformStage } from './contract';

/**
 * 校验实际输出字段模型是否与预期模型完全一致
 * @description 核对字段集合、已确定的测量类型及分类顺序，不重复执行原始值解析
 * @param expected 语义计划推导出的预期字段模型
 * @param actual 计算结果返回的实际字段模型
 * @throws {RetikzDataError} 字段数量不一致、存在重复字段，或字段类型与分类顺序不匹配
 */
export const assertDataTransformModel = (expected: FieldModel, actual: FieldModel): void => {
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

/**
 * 校验变换结果的字段模型与所有已确定类型字段的值域
 * @description 忽略 `undefined` 与 `NaN` 缺失值；分类字段须为字符串或有限数字，连续与时间字段须为有限数字
 * @param expected 预期输出字段模型
 * @param result 待校验的变换计算结果
 * @throws {RetikzDataError} 模型不匹配，或任意行的字段值不符合其声明的测量类型
 */
export const assertDataTransformResult = (expected: FieldModel, result: DataTransformResult): void => {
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
 * 校验变换结果并构造 `DataView`；即使行数组为空仍保留完整字段模型与分类顺序
 * @param resolution 用于核对最终输出模型的语义计划
 * @param result 包含规范数据行与字段模型的计算结果
 * @returns 校验通过后构造的 `DataView`
 * @throws {RetikzDataError} 结果字段模型或值域与预期不符时抛出
 */
export const ingestDataTransformResult = (
  resolution: DataTransformResolution,
  result: DataTransformResult,
): DataView => {
  const expected = resolution.stages.at(-1)?.outputModel ?? resolution.inputModel;
  assertDataTransformResult(expected, result);
  return createDataView(result.rows, result.model);
};

/**
 * 检查取消信号是否已触发，已中止时立即抛出取消错误
 * @param signal 可选请求取消信号
 * @throws {RetikzDataError} `signal.aborted` 为 `true` 时抛出
 */
export const assertDataExecutionActive = (signal?: AbortSignal): void => {
  if (signal?.aborted) throw new RetikzDataError('data: execution cancelled', { cause: signal.reason });
};

/**
 * 检查实际输入是否已携带需要预检保障的行级或组级来源标记
 * @template TSource 原生数据源句柄类型
 * @param input 当前阶段的实际输入
 * @returns 输入为计算结果且任意行携带 `SOURCE_INDEX` 或 `SOURCE_INDICES` 时返回 `true`
 */
export const hasDataProvenance = <TSource>(input: InputDataTransformStage<TSource>): boolean =>
  input.kind === 'result' &&
  input.result.rows.some(row => readSourceIndex(row) !== undefined || readSourceIndices(row) !== undefined);
