import type { ValueOf } from '@retikz/foundation';

/** 数据测量字段类型 */
export const FieldMeasurementType = {
  /** 连续值 */
  Continuous: 'continuous',
  /** 离散值 */
  Categorical: 'categorical',
  /** 时间值 */
  Temporal: 'temporal',
} as const;

/** 分类字段顺序策略 */
export const BuiltinCategoryOrderMode = {
  /** 按绑定数据里的首次出现顺序排列分类值 */
  Appearance: 'appearance',
  /** 按分类值升序排列；数值用数值比较，其余用字符串比较 */
  Ascending: 'ascending',
  /** 按分类值降序排列；数值用数值比较，其余用字符串比较 */
  Descending: 'descending',
  /** 按文本与整数片段自然升序排列，比较等价时保留出现序 */
  NaturalAscending: 'naturalAscending',
  /** 按文本与整数片段自然降序排列，比较等价时保留出现序 */
  NaturalDescending: 'naturalDescending',
} as const;

/** 内置字段值解析格式名 */
export const BuiltinDataFieldFormat = {
  /** temporal：严格 ISO（默认，等价不写 format） */
  Iso: 'iso',
  /** temporal：数值 / 数值串按 epoch 秒换算为毫秒 */
  EpochSeconds: 'epochSeconds',
  /** temporal：数值 / 数值串按 epoch 毫秒 */
  EpochMillis: 'epochMillis',
  /** temporal：严格 YYYY/MM/DD 斜杠日期 */
  SlashDate: 'slashDate',
  /** continuous：宽松数字串 */
  NumberString: 'numberString',
  /** continuous：百分比串 */
  Percent: 'percent',
} as const;

/** 字段测量类型取值 */
export type FieldMeasurementType = ValueOf<typeof FieldMeasurementType>;

/** 分类字段顺序策略取值 */
export type BuiltinCategoryOrderMode = ValueOf<typeof BuiltinCategoryOrderMode>;

/** 内置字段值解析格式名取值 */
export type BuiltinDataFieldFormat = ValueOf<typeof BuiltinDataFieldFormat>;
