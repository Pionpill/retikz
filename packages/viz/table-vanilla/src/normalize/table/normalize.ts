import type { IRTable } from '@retikz/table';
import { createDetailTableIR, createManualTableIR, TABLE_NAMESPACE, TableComposite } from '@retikz/table';

import type { InputTable } from './types';
import { InputTableKind } from './types';

/** 将 Table authoring 输入归一化为唯一的 Table Source IR */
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
