import type { AnyCompositeDefinition } from '@retikz/core';
import type { DataRecord, IRDataExecution } from '@retikz/data';
import type { RequireExactlyOne } from '@retikz/foundation';
import type { LayoutProps } from '@retikz/react';
import type { CompileOptions } from '@retikz/reconciler';
import type { IRTable, PreparedTableData, TableLayoutManifest, TablesLoweringOptions } from '@retikz/table';
import type { InputTableEmbed, InputTableData } from '@retikz/table-vanilla';
import { tableInputEmbedAdapter } from '@retikz/table-vanilla';
import type { InputEmbedAdapter } from '@retikz/vanilla';
import type { CSSProperties, FC } from 'react';

import { TableDisplayName } from './display-name';
import { createReactTableInput, ReactTableRuntimeKind, resolveReactTableRuntime } from './table-runtime';
import { TableRuntimeView } from './table-view';

/** 独立渲染表格时透传给 `<Layout>` 的宿主展示与编译属性 */
export type TableLayoutHostProps = Pick<
  LayoutProps & CompileOptions,
  | 'handlers'
  | 'width'
  | 'height'
  | 'viewBox'
  | 'theme'
  | 'themeDefinitions'
  | 'className'
  | 'renderer'
  | 'animate'
  | 'snapshotAt'
  | 'animationRef'
  | 'animations'
  | 'idPrefix'
  | 'nodeDistance'
  | 'fontSize'
  | 'shapes'
  | 'boundaries'
  | 'clips'
  | 'arrows'
  | 'patterns'
  | 'paths'
  | 'lowerTex'
> & {
  /** 独立渲染模式下外层 `<Layout>` 容器的内联 CSS 样式 */
  containerStyle?: CSSProperties;
};

/** `<Table>`、`<DetailTable>` 与 `<ManualTable>` 共享的宿主与扩展属性 */
export type TableCommonProps = TableLayoutHostProps &
  TablesLoweringOptions & {
    /** 单元格内嵌 Tier 2 内容所需的额外组合定义 */
    composites?: ReadonlyArray<AnyCompositeDefinition>;
    /**
     * 独立渲染完成且布局清单内容发生变化时触发的回调
     *
     * @param manifest 本次编译产出的只读表格布局清单
     */
    onManifest?: (manifest: TableLayoutManifest) => void;
  };

/** 通用表格的数据供给属性，`datasets` 与 `preparedData` 互斥 */
export type TableDatasetProps = InputTableData;

/** 明细表格的数据供给属性，须在 `rows` 与 `preparedData` 中二选一 */
export type DetailTableDatasetProps = RequireExactlyOne<{
  /** 明细表格直接消费的原始记录数组，与 `preparedData` 互斥 */
  rows: Array<DataRecord>;
  /** 已完成异步准备的表格数据结果，与 `rows` 互斥 */
  preparedData: PreparedTableData;
}>;

/** `<Table>` 通用表格组件的属性 */
export type TableProps = TableCommonProps &
  TableDatasetProps & {
    /** 已构造的完整顶层表格组合 IR */
    spec: IRTable;
    /** 补充到 `spec` 的根数据执行配置；不可与 `spec.dataExecution` 同时提供，且不适用于手工表格 */
    dataExecution?: IRDataExecution;
  };

/**
 * 附带静态 Tier 2 嵌入式适配器协议的表格 React 组件类型
 *
 * @template TProps 可嵌入表格组件接受的属性类型
 */
export type InputEmbeddableTableComponent<TProps> = FC<TProps> & {
  /** 标识可由 Core React `<Layout>` 收集的 Tier 2 嵌入式组件 */
  isTier2Embeddable: true;
  /** 将表格输入接入 Core 编译管线的领域适配器 */
  inputEmbedAdapter: InputEmbedAdapter<InputTableEmbed>;
  /**
   * 将 React 组件属性转换为可供 Vanilla 适配器消费的嵌入输入
   *
   * @param props 表格 React 组件接收的属性对象
   * @returns 供 `tableInputEmbedAdapter` 消费的标准化嵌入输入
   */
  createInputEmbedProps: (props: Readonly<Record<string, unknown>>) => InputTableEmbed;
};

const TableComponent: FC<TableProps> = props => (
  <TableRuntimeView runtime={resolveReactTableRuntime(ReactTableRuntimeKind.Table, props)} />
);

/** 渲染任意合法顶层表格 IR 的通用 React 组件，既可独立使用也可嵌入 Core `<Layout>` */
export const Table = TableComponent as InputEmbeddableTableComponent<TableProps>;
Table.displayName = TableDisplayName.Table;
Table.isTier2Embeddable = true;
Table.inputEmbedAdapter = tableInputEmbedAdapter;
Table.createInputEmbedProps = props => createReactTableInput(ReactTableRuntimeKind.Table, props as TableProps);
