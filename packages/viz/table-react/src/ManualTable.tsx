import type { InputManualTableConfig } from '@retikz/table';
import { tableInputEmbedAdapter } from '@retikz/table-vanilla';
import type { FC, ReactNode } from 'react';

import { TableDisplayName } from './display-name';
import type { InputEmbeddableTableComponent, TableCommonProps } from './Table';
import { createReactTableInput, ReactTableRuntimeKind, resolveReactTableRuntime } from './table-runtime';
import { TableRuntimeView } from './table-view';

type ManualTableRootProps = TableCommonProps & Omit<InputManualTableConfig, 'rowKinds' | 'rows'>;

type ManualTableRowsPropsMode = {
  /** 与手工表格 IR 一致的矩形行优先单元格矩阵 */
  rows: InputManualTableConfig['rows'];
  /** 可选的逐行语义类型列表，与 `<Row>` 子节点互斥 */
  rowKinds?: InputManualTableConfig['rowKinds'];
  /** 使用 `rows` 时与 `children` 互斥 */
  children?: never;
};

type ManualTableChildrenMode = {
  /** 使用 `<Row>` 子节点时与 `rows` 互斥 */
  rows?: never;
  /** 使用 `<Row>` 子节点时与 `rowKinds` 互斥 */
  rowKinds?: never;
  /** 按行声明的 `<Row>` 子节点，与 `rows` 及 `rowKinds` 互斥 */
  children: ReactNode;
};

/** `<ManualTable>` 手工表格组件的属性 */
export type ManualTableProps = ManualTableRootProps & (ManualTableRowsPropsMode | ManualTableChildrenMode);

const ManualTableComponent: FC<ManualTableProps> = props => (
  <TableRuntimeView runtime={resolveReactTableRuntime(ReactTableRuntimeKind.Manual, props)} />
);

/** 根据矩形 `rows` 矩阵或 `<Row>` / `<Cell>` 子节点构造并渲染手工表格，既可独立使用也可嵌入 Core `<Layout>` */
export const ManualTable = ManualTableComponent as InputEmbeddableTableComponent<ManualTableProps>;
ManualTable.displayName = TableDisplayName.ManualTable;
ManualTable.isTier2Embeddable = true;
ManualTable.inputEmbedAdapter = tableInputEmbedAdapter;
ManualTable.createInputEmbedProps = props =>
  createReactTableInput(ReactTableRuntimeKind.Manual, props as ManualTableProps);
