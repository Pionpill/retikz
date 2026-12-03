import { isFiniteNumber } from '@retikz/math';

import { RetikzDataError } from '../error';
import type { DataRecord } from '../shared';
import { coerceValue, resolveValueCoercer } from './coerce';
import { FieldMeasurementType } from './constants';
import type { FieldSourcePathMap, FieldMeasurementTypeMap, CanonicalFieldValue } from './contract';
import { physicalFieldPathOf, prepareFieldReader, resolveFieldPath } from './field';

/** 按最终字段类型把自定义 parser 输出收窄到 canonical 值域 */
const asParsedValue = (value: CanonicalFieldValue, type: FieldMeasurementType): CanonicalFieldValue => {
  if (type === FieldMeasurementType.Categorical) {
    return typeof value === 'string' || isFiniteNumber(value) ? value : undefined;
  }

  if (typeof value !== 'number') return undefined;

  return isFiniteNumber(value) ? value : NaN;
};

/** 判断 coercion / parser 结果是否满足指定字段测量类型的有效值域 */
const isCoercedValid = (value: unknown, type: FieldMeasurementType): boolean => {
  if (type === FieldMeasurementType.Categorical) return value !== undefined && value !== null;
  return isFiniteNumber(value);
};

/**
 * 按字段类型与解析器把原始数据行归一化为规范行数组
 * @description 每个逻辑字段会先按 `fieldMap` 找到物理路径读取原始值，再经自定义解析器或内置转换写回顶层逻辑字段名，不修改输入行对象
 * @param rows 原始数据行数组
 * @param fieldTypeMap 逻辑字段名到测量类型的映射
 * @param fieldMap 可选逻辑字段名到原始数据路径的映射
 * @param parsers 可选逐字段自定义解析函数映射，优先于内置值转换
 * @returns 归一化后的新行数组，保留原行上的其余属性
 * @throws {RetikzDataError} 某个字段的自定义解析函数抛出异常
 */
export const resolveDataRows = (
  rows: Array<DataRecord>,
  fieldTypeMap: FieldMeasurementTypeMap,
  fieldMap?: FieldSourcePathMap,
  parsers?: Map<string, (raw: unknown) => CanonicalFieldValue>,
): Array<DataRecord> => {
  const fields = Array.from(fieldTypeMap, ([logical, type]) => {
    const parser = parsers?.get(logical);
    const convert =
      parser === undefined
        ? resolveValueCoercer(type)
        : (value: unknown) => {
            try {
              return asParsedValue(parser(value), type);
            } catch (cause) {
              if (cause instanceof RetikzDataError) throw cause;
              throw new RetikzDataError(`data: parser failed for field "${logical}"`, { cause, path: logical });
            }
          };
    return { logical, read: prepareFieldReader(physicalFieldPathOf(logical, fieldMap)), convert };
  });
  return rows.map(row => {
    const canonical: DataRecord = { ...row };
    for (const { logical, read, convert } of fields) canonical[logical] = convert(read(row));
    return canonical;
  });
};

/** 判断原始数据值是否缺失；缺失与非法值在诊断中分别计数 */
const isMissingRaw = (raw: unknown): boolean => raw === undefined || raw === null;

/**
 * 抽样检查绑定数据，确保每个字段在样本内至少有一个可转换的有效值
 * @description 面向原始数据行；当某字段在样本内全为缺失或非法值时立即报错并给出计数，避免下游静默产出空结果
 * @param rows 原始数据行数组；为空时直接跳过校验
 * @param fieldTypeMap 需要检查的逻辑字段及目标类型映射
 * @param sampleRows 最多抽样检查的前置行数
 * @throws {RetikzDataError} 某个字段在抽样范围内不存在任何有效值
 */
export const assertBoundData = (
  rows: Array<DataRecord>,
  fieldTypeMap: FieldMeasurementTypeMap,
  sampleRows: number,
): void => {
  const limit = Math.min(rows.length, sampleRows);
  if (limit === 0) return;

  for (const [logical, type] of fieldTypeMap) {
    let valid = false;
    let invalidCount = 0;
    let missingCount = 0;

    for (let index = 0; index < limit; index++) {
      const raw = resolveFieldPath(rows[index], logical);
      if (isCoercedValid(coerceValue(raw, type), type)) {
        valid = true;
        break;
      }

      if (isMissingRaw(raw)) missingCount += 1;
      else invalidCount += 1;
    }

    if (!valid) {
      throw new RetikzDataError(
        `data: field "${logical}" has no valid values in the sampled data: ${invalidCount}/${limit} invalid, ${missingCount}/${limit} missing (check fieldMap / dataset)`,
      );
    }
  }
};

/**
 * 全量校验归一化后的数据行，发现任意缺失或非法字段值时立即报错
 * @param normalized 已归一化的数据行数组
 * @param fieldTypeMap 需要检查的逻辑字段及测量类型映射
 * @throws {RetikzDataError} 任意行中存在不符合目标测量类型的字段值或缺失值
 */
export const assertAllValuesValid = (normalized: Array<DataRecord>, fieldTypeMap: FieldMeasurementTypeMap): void => {
  for (const [logical, type] of fieldTypeMap) {
    for (let index = 0; index < normalized.length; index++) {
      const value = normalized[index][logical];
      if (isCoercedValid(value, type)) continue;

      const shown =
        isMissingRaw(value) || (typeof value === 'number' && Number.isNaN(value))
          ? 'missing or invalid'
          : `invalid value ${JSON.stringify(value)}`;
      throw new RetikzDataError(`data: field "${logical}" has ${shown} at row ${index} (invalid:'error')`);
    }
  }
};
