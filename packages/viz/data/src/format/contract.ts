import type { FieldMeasurementType, CanonicalFieldValue } from '../model';

/**
 * 字段值解析格式的运行时定义
 * @description 用于把原始字符串或数值解析成规范字段值；定义对象仅在运行时注册使用，JSON IR 中只需在 `IRDataFieldDefinition.format` 写格式名
 */
export type FieldFormatDefinition = {
  /** 格式注册名，对应 `IRDataFieldDefinition.format`；必须非空且不能与内置格式重名 */
  name: string;
  /** 该格式对应的字段测量类型；当字段声明省略 `type` 时由它决定最终类型 */
  impliedType: FieldMeasurementType;
  /** 把原始值解析为运行时规范值；返回 `undefined` 或 `NaN` 表示该值无法解析 */
  parse: (raw: unknown) => CanonicalFieldValue;
};

/**
 * 定义一个字段值解析格式
 * @param def 格式名称、蕴含类型与解析函数；注册时校验名称冲突
 * @returns 原样返回传入的定义对象，不会自动注册
 * @example
 * ```ts
 * import { defineFieldFormat, FieldMeasurementType, resolveFormatRegistry } from '@retikz/data';
 *
 * const yuanFormat = defineFieldFormat({
 *   name: 'yuan',
 *   impliedType: FieldMeasurementType.Continuous,
 *   parse: raw => (typeof raw === 'string' && raw.endsWith('元') ? Number(raw.slice(0, -1)) : NaN),
 * });
 * const registry = resolveFormatRegistry([yuanFormat]);
 * ```
 */
export const defineFieldFormat = (def: FieldFormatDefinition): FieldFormatDefinition => def;
