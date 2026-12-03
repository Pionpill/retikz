import { isFiniteNumber } from '@retikz/math';

import { FieldMeasurementType } from './constants';
import { isIsoDateString } from './field';

/** 校验 ISO 字符串日期部分是否为真实日历日期，避免 Date.parse 自动滚动非法日期 */
const isValidIsoCalendarDate = (value: string): boolean => {
  const [yearText, monthText, dayText] = value.slice(0, 10).split('-');
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);

  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

/** 数值 coercion：number 原样，safe-integer bigint 转 number，严格数字串转 number，其余转 NaN */
const coerceNumber = (value: unknown): number => {
  switch (typeof value) {
    case 'number':
      return isFiniteNumber(value) ? value : NaN;
    case 'bigint': {
      const numeric = Number(value);
      return Number.isSafeInteger(numeric) ? numeric : NaN;
    }
    case 'string': {
      // 仅接受十进制或科学计数法
      const NUMERIC_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
      const trimmed = value.trim();
      const numeric = NUMERIC_RE.test(trimmed) ? Number(trimmed) : NaN;
      return isFiniteNumber(numeric) ? numeric : NaN;
    }
    default:
      return NaN;
  }
};

/** 分类 coercion：string / finite number 原样，boolean 转字符串，其余跳过 */
const coerceCategory = (value: unknown): string | number | undefined => {
  switch (typeof value) {
    case 'string':
      return value;
    case 'number':
      return isFiniteNumber(value) ? value : undefined;
    case 'boolean':
      return String(value);
    default:
      return undefined;
  }
};

/**
 * 把原始时间值转换为毫秒级 Unix 时间戳
 * @description 支持有效 `Date` 实例、有限数字和合法日历的 ISO 日期/时间字符串
 * @param value 待转换的原始值
 * @returns 对应的毫秒时间戳；无法解析或非法时返回 `null`
 */
export const coerceTimestamp = (value: unknown): number | null => {
  switch (typeof value) {
    case 'object': {
      const stamp = value instanceof Date ? value.getTime() : NaN;
      return Number.isNaN(stamp) ? null : stamp;
    }
    case 'number':
      return isFiniteNumber(value) ? value : null;
    case 'string': {
      const parsed =
        isIsoDateString(value) && isValidIsoCalendarDate(value) ? Date.parse(value.replace(' ', 'T')) : NaN;
      return Number.isNaN(parsed) ? null : parsed;
    }
    default:
      return null;
  }
};

const coerceTemporal = (value: unknown): number => coerceTimestamp(value) ?? NaN;

/** ⚡按列选择一次转换函数，复用同一套标量转换语义 */
export const resolveValueCoercer = (type: FieldMeasurementType) => {
  switch (type) {
    case FieldMeasurementType.Temporal:
      return coerceTemporal;
    case FieldMeasurementType.Categorical:
      return coerceCategory;
    default:
      return coerceNumber;
  }
};

/**
 * 按字段测量类型把原始值转换为运行时规范值
 * @description 连续字段转为数字，时间字段转为毫秒时间戳，分类字段转为字符串或有限数字（布尔值会转为字符串）
 * @param value 待转换的原始值
 * @param type 目标字段测量类型
 * @returns 转换后的规范值；连续或时间字段非法时返回 `NaN`，分类字段非法时返回 `undefined`
 */
export const coerceValue = (value: unknown, type: FieldMeasurementType): string | number | undefined =>
  resolveValueCoercer(type)(value);
