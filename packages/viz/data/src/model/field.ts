import { isFiniteNumber } from '@retikz/math';

import { RetikzDataError } from '../error';
import type { DataRecord } from '../shared';
import { FieldMeasurementType } from './constants';
import type { FieldSourcePathMap, FieldMeasurementTypeMap } from './contract';
import type { IRDataModel } from './schema';

/** 未显式映射的逻辑字段保留原名，不从映射对象的原型读取路径 */
export const physicalFieldPathOf = (field: string, mapping?: FieldSourcePathMap): string =>
  mapping !== undefined && Object.hasOwn(mapping, field) ? mapping[field] : field;

const readPathSegments = (row: DataRecord, segments: Array<string>): unknown => {
  let current: unknown = row;

  for (const key of segments) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[key];
  }

  return current;
};

/**
 * 按点分路径从数据行中读取字段值
 * @description 优先匹配行顶层的精确同名键（兼容已扁平化写入的 `user.age` 字段），未命中时再按 `.` 分段逐层下钻
 * @param row 目标数据行
 * @param path 字段名或点分路径（如 `'customer.city'`）
 * @returns 读取到的字段值；路径中任意一级缺失时返回 `undefined`
 */
export const resolveFieldPath = (row: DataRecord, path: string): unknown => {
  if (Object.prototype.hasOwnProperty.call(row, path)) return row[path];

  return readPathSegments(row, path.split('.'));
};

/** ⚡为同一批行准备读取函数，保留带点字面键优先的路径语义 */
export const prepareFieldReader = (path: string): ((row: DataRecord) => unknown) => {
  if (!path.includes('.')) return row => row[path];
  const segments = path.split('.');
  return row => (Object.hasOwn(row, path) ? row[path] : readPathSegments(row, segments));
};

/**
 * 字段类型自动推断的内部采样上限
 * @description 采样上限保证推断成本有界；需要稳定语义时应在 data.model 显式声明字段 type
 */
const MAX_SCAN_ROWS = 1000;

/** 字段类型自动推断最多采集的非空样本数 */
const MAX_SAMPLE_VALUES = 100;

/** 严格 ISO 日期字面量；用于 temporal 自动推断 */
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 带时间部分的 ISO 日期时间字面量；用于 temporal 自动推断 */
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

/**
 * 判断字符串是否符合内置时间推断支持的 ISO 日期或日期时间格式
 * @param value 待检测字符串
 * @returns 匹配 `YYYY-MM-DD` 或带时区的 ISO 日期时间格式时返回 `true`
 */
export const isIsoDateString = (value: string): boolean => ISO_DATE_RE.test(value) || ISO_DATETIME_RE.test(value);

/**
 * 从原始值列表中提取去重后的分类值集合
 * @description 仅保留字符串与有限数字，按首次出现顺序去重，不执行排序
 * @param values 待扫描的字段值数组
 * @returns 按首次出现顺序排列的不重复分类值数组
 */
export const inferCategoryDomain = (values: Array<unknown>): Array<string | number> => {
  const domain = new Set<string | number>();

  for (const value of values) {
    if (typeof value !== 'string' && !isFiniteNumber(value)) continue;
    domain.add(value);
  }

  return [...domain];
};

/** 单个字段样本值的测量类型推断策略：Date/string ISO -> temporal，bigint/finite number -> continuous，boolean/string -> categorical */
const classifyFieldType = (value: unknown): FieldMeasurementType | undefined => {
  if (value instanceof Date) return FieldMeasurementType.Temporal;
  if (typeof value === 'bigint') return FieldMeasurementType.Continuous;
  if (typeof value === 'number') return isFiniteNumber(value) ? FieldMeasurementType.Continuous : undefined;
  if (typeof value === 'string')
    return isIsoDateString(value) ? FieldMeasurementType.Temporal : FieldMeasurementType.Categorical;
  if (typeof value === 'boolean') return FieldMeasurementType.Categorical;

  return undefined;
};

/**
 * 从数据行抽样推断指定字段的测量类型
 * @description 最多扫描前 1000 行、采集 100 个非空样本；无有效样本或混有多种类型时回退为 `FieldMeasurementType.Categorical`
 * @param rows 原始数据行数组
 * @param path 字段名或点分路径
 * @returns 推断得到的字段测量类型
 */
export const inferFieldType = (rows: Array<DataRecord>, path: string): FieldMeasurementType => {
  const observedTypes = new Set<FieldMeasurementType>();
  let sampleCount = 0;
  const scanLimit = Math.min(rows.length, MAX_SCAN_ROWS);

  for (let index = 0; index < scanLimit && sampleCount < MAX_SAMPLE_VALUES; index++) {
    const value = resolveFieldPath(rows[index], path);
    if (value === null || value === undefined) continue;

    const type = classifyFieldType(value);
    if (type === undefined) continue;

    observedTypes.add(type);
    sampleCount++;
  }

  if (sampleCount === 0) return FieldMeasurementType.Categorical;
  if (observedTypes.size > 1) return FieldMeasurementType.Categorical;

  return observedTypes.has(FieldMeasurementType.Temporal)
    ? FieldMeasurementType.Temporal
    : observedTypes.has(FieldMeasurementType.Continuous)
      ? FieldMeasurementType.Continuous
      : FieldMeasurementType.Categorical;
};

/**
 * 解析所有被引用源字段的测量类型映射
 * @description 提供了 `model` 时启用严格模式，所有被引用的字段都必须在模型中声明；模型中省略 `type` 的字段仍会从数据抽样推断
 * @param model 可选数据模型声明
 * @param rows 原始数据行数组
 * @param sourceFields 被引用的逻辑字段名集合
 * @param fieldMap 可选逻辑字段名到物理路径的映射
 * @returns 逻辑字段名到测量类型的映射
 * @throws {RetikzDataError} `model` 中存在重复字段名，或严格模式下引用了未声明字段
 */
export const resolveFieldTypes = (
  model: IRDataModel | undefined,
  rows: Array<DataRecord>,
  sourceFields: Set<string>,
  fieldMap?: FieldSourcePathMap,
): FieldMeasurementTypeMap => {
  const fieldTypeMap: FieldMeasurementTypeMap = new Map();
  if (model !== undefined) {
    const declaredNameMap = new Set<string>();
    const declaredTypeMap: FieldMeasurementTypeMap = new Map();

    for (const field of model) {
      if (declaredNameMap.has(field.name)) {
        throw new RetikzDataError(`data: duplicate field "${field.name}" in data.model`);
      }

      declaredNameMap.add(field.name);
      if (field.type !== undefined) declaredTypeMap.set(field.name, field.type);
    }

    for (const field of sourceFields) {
      if (!declaredNameMap.has(field)) {
        throw new RetikzDataError(
          `data: unknown field "${field}" (data.model is declared; all referenced source fields must be listed)`,
        );
      }

      fieldTypeMap.set(field, declaredTypeMap.get(field) ?? inferFieldType(rows, physicalFieldPathOf(field, fieldMap)));
    }
  } else {
    for (const field of sourceFields) {
      fieldTypeMap.set(field, inferFieldType(rows, physicalFieldPathOf(field, fieldMap)));
    }
  }

  return fieldTypeMap;
};
