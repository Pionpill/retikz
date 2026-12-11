import type { AnyTableStructureDefinition } from '../../contract';
import { DETAIL_TABLE_STRUCTURE } from './detail';
import { MANUAL_TABLE_STRUCTURE } from './manual';

/** 内置表格结构定义列表 */
export const BUILTIN_TABLE_STRUCTURES: ReadonlyArray<AnyTableStructureDefinition> = [
  MANUAL_TABLE_STRUCTURE,
  DETAIL_TABLE_STRUCTURE,
];
