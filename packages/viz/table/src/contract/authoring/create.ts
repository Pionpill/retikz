import type { IRDetailTable, IRManualTable, IRTableDetailColumn } from '../../schemas';
import { TABLE_NAMESPACE, TableCellPayloadKind, TableComposite, TableStructureKind } from '../../schemas';
import type { InputDetailTableConfig, InputManualTableConfig, InputTableDetailColumn } from './types';

/** 将明细列的字符串列头规范化为标量值载荷 */
const buildDetailColumn = (column: InputTableDetailColumn): IRTableDetailColumn => {
  const { header, ...fields } = column;
  if (header === undefined) return fields;

  return {
    ...fields,
    header: typeof header === 'string' ? { kind: TableCellPayloadKind.Value, value: header } : header,
  };
};

/**
 * 根据明细表格配置构造独立的明细表格 IR
 *
 * @param input 明细表格作者输入配置，包含外部数据引用与列定义
 * @returns 深拷贝后的独立明细表格 IR
 */
export const createDetailTableIR = (input: InputDetailTableConfig): IRDetailTable => {
  const { dataRef, model, columns, header, ...root } = input;
  return structuredClone({
    namespace: TABLE_NAMESPACE,
    type: TableComposite.Table,
    ...root,
    data: {
      reference: dataRef,
      ...(model === undefined ? {} : { model }),
    },
    structure: {
      kind: TableStructureKind.Detail,
      columns: columns.map(buildDetailColumn),
      ...(header === undefined ? {} : { header }),
    },
  });
};

/**
 * 根据手工表格配置构造独立的手工表格 IR
 *
 * @param input 手工表格作者输入配置，包含二维单元格矩阵与可选行类型
 * @returns 深拷贝后的独立手工表格 IR
 */
export const createManualTableIR = (input: InputManualTableConfig): IRManualTable => {
  const { rows, rowKinds, ...root } = input;
  return structuredClone({
    namespace: TABLE_NAMESPACE,
    type: TableComposite.Table,
    ...root,
    structure: {
      kind: TableStructureKind.Manual,
      rows,
      ...(rowKinds === undefined ? {} : { rowKinds }),
    },
  });
};
