import type { ValueOf } from '@retikz/foundation';

/** 单元格内容来源枚举 */
export const TableCellSourceKind = {
  /** 来自手工表格结构的显式单元格 */
  Manual: 'manual',
  /** 来自外部数据字段 */
  Field: 'field',
  /** 由结构定义自动生成 */
  Generated: 'generated',
} as const;

/** 单元格内容来源类型 */
export type TableCellSourceKind = ValueOf<typeof TableCellSourceKind>;
