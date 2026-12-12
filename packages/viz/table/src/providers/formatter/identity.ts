import { strictObject } from 'zod';

import { defineCellFormatter } from '../../contract';
import { BuiltinTableCellFormatter } from '../../schemas';

/** 原样保留原始标量值的内置单元格格式化器 */
export const IDENTITY_CELL_FORMATTER = defineCellFormatter({
  name: BuiltinTableCellFormatter.Identity,
  optionsSchema: strictObject({}),
  format: ({ value }) => value,
});
