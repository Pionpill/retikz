import type { RequireExactlyOne } from '@retikz/foundation';
import type { InputDetailTableConfig, InputTableDetailColumn } from '@retikz/table';
import { tableInputEmbedAdapter } from '@retikz/table-vanilla';
import type { FC, ReactNode } from 'react';

import { TableDisplayName } from './display-name';
import type { InputEmbeddableTableComponent, TableCommonProps, DetailTableDatasetProps } from './Table';
import { createReactTableInput, ReactTableRuntimeKind, resolveReactTableRuntime } from './table-runtime';
import { TableRuntimeView } from './table-view';

type DetailTableRootProps = TableCommonProps & DetailTableDatasetProps & Omit<InputDetailTableConfig, 'columns'>;

/** `<DetailTable>` 明细表格组件的属性 */
export type DetailTableProps = DetailTableRootProps &
  RequireExactlyOne<{
    /** 按显示顺序声明的明细列配置数组，与 `children` 互斥 */
    columns: Array<InputTableDetailColumn>;
    /** 按声明顺序排列的 `<DetailColumn>` 子节点，与 `columns` 互斥 */
    children: ReactNode;
  }>;

const DetailTableComponent: FC<DetailTableProps> = props => (
  <TableRuntimeView runtime={resolveReactTableRuntime(ReactTableRuntimeKind.Detail, props)} />
);

/** 根据记录数据与列配置构造并渲染明细表格，既可独立使用也可嵌入 Core `<Layout>` */
export const DetailTable = DetailTableComponent as InputEmbeddableTableComponent<DetailTableProps>;
DetailTable.displayName = TableDisplayName.DetailTable;
DetailTable.isTier2Embeddable = true;
DetailTable.inputEmbedAdapter = tableInputEmbedAdapter;
DetailTable.createInputEmbedProps = props =>
  createReactTableInput(ReactTableRuntimeKind.Detail, props as DetailTableProps);
