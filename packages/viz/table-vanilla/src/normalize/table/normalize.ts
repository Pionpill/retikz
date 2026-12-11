import type { IRTable } from '@retikz/table';
import { createDetailTableIR, createManualTableIR, TABLE_NAMESPACE, TableComposite } from '@retikz/table';

import type { InputTable } from './types';
import { InputTableKind } from './types';

/**
 * 将无框架表格作者输入归一化为顶层表格组合 IR
 *
 * @param table 明细、手工或自定义结构表格作者输入
 * @returns 规范化的顶层表格组合 IR
 */
export const normalizeTable = (table: InputTable): IRTable => {
  switch (table.kind) {
    case InputTableKind.Detail:
      return createDetailTableIR(table.input);
    case InputTableKind.Manual:
      return createManualTableIR(table.input);
    case InputTableKind.Custom:
      return {
        namespace: TABLE_NAMESPACE,
        type: TableComposite.Table,
        ...table.input,
      };
  }
};
