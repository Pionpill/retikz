import type { ValueOf } from '@retikz/foundation';

/** 字段测量类型 */
export const FieldMeasurementType = {
  /** 连续数值，如身高、金额、温度 */
  Continuous: 'continuous',
  /** 离散类别，如城市、品类、状态 */
  Categorical: 'categorical',
  /** 时间或日期，运行时统一规范为毫秒时间戳 */
  Temporal: 'temporal',
} as const;

/** 内置分类字段排序策略 */
export const BuiltinCategoryOrderMode = {
  /** 按绑定数据中的首次出现顺序排列分类值 */
  Appearance: 'appearance',
  /** 按分类值升序排列；纯数值按大小比较，其余按字符串比较 */
  Ascending: 'ascending',
  /** 按分类值降序排列；纯数值按大小比较，其余按字符串比较 */
  Descending: 'descending',
  /** 按文本与整数片段自然升序排列（如 `item2` 排在 `item10` 前），等价时保留出现顺序 */
  NaturalAscending: 'naturalAscending',
  /** 按文本与整数片段自然降序排列，等价时保留出现顺序 */
  NaturalDescending: 'naturalDescending',
} as const;

/** 内置字段值解析格式名 */
export const BuiltinDataFieldFormat = {
  /** 时间字段：严格 ISO 日期或日期时间字符串（默认格式，等价于省略 `format`） */
  Iso: 'iso',
  /** 时间字段：把秒级 Unix 时间戳（数字或数字串）换算为毫秒 */
  EpochSeconds: 'epochSeconds',
  /** 时间字段：把毫秒级 Unix 时间戳（数字或数字串）直接视为毫秒 */
  EpochMillis: 'epochMillis',
  /** 时间字段：严格 `YYYY/MM/DD` 斜杠日期，按 UTC 零点解析 */
  SlashDate: 'slashDate',
  /** 连续字段：允许前后空白与千分位逗号的宽松数字串 */
  NumberString: 'numberString',
  /** 连续字段：带 `%` 的百分比字符串（如 `'50%'` 转为 `0.5`）或百分数值 */
  Percent: 'percent',
} as const;

/** 字段测量类型取值 */
export type FieldMeasurementType = ValueOf<typeof FieldMeasurementType>;

/** 分类字段顺序策略取值 */
export type BuiltinCategoryOrderMode = ValueOf<typeof BuiltinCategoryOrderMode>;

/** 内置字段值解析格式名取值 */
export type BuiltinDataFieldFormat = ValueOf<typeof BuiltinDataFieldFormat>;
