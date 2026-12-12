import { strictObject } from 'zod';

import { defineCellPresentation } from '../../contract';
import { BuiltinTableCellPresentation } from '../../schemas';

/** 将标量值转为 Core 文本节点的内置单元格呈现器 */
export const TEXT_CELL_PRESENTATION = defineCellPresentation({
  name: BuiltinTableCellPresentation.Text,
  optionsSchema: strictObject({}),
  present: ({ value }) => ({
    type: 'node',
    position: [0, 0],
    text: value === null ? '' : String(value),
    style: { stroke: 'none', fill: 'none' },
    layout: { padding: 0 },
  }),
});
