import type { IRChild } from '@retikz/core';
import type { IRDataScalarValue } from '@retikz/data';
import type { BoundsInsets } from '@retikz/math';

import type {
  IRTableCellAppearance,
  IRTableCellBorders,
  IRTableCellPayload,
  TableCellFit,
  TableCellLocation,
  TableCellOverflow,
  TableCellRole,
  TableHorizontalAlignment,
  TableRowKind,
  TableVerticalAlignment,
} from '../schemas';
import type { DeepReadonly } from '../shared';
import type { TableCellSource } from './structure';

/** 规范化后的表格行 */
export type SemanticTableRow = Readonly<{
  /** 可选稳定行标识 */
  id?: string;
  /** 规范行声明下标 */
  index: number;
  /** 行语义类型 */
  kind: TableRowKind;
  /** 明细行对应的外部数据记录下标 */
  sourceIndex?: number;
}>;

/** 规范化后的表格列 */
export type SemanticTableColumn = Readonly<{
  /** 可选稳定列标识 */
  id?: string;
  /** 规范列声明下标 */
  index: number;
  /** 明细列绑定的外部字段路径 */
  field?: string;
}>;

/** 已补全默认值的单元格矩形跨度 */
export type CanonicalTableCellSpan = Readonly<{
  /** 连续覆盖的行数 */
  rows: number;
  /** 连续覆盖的列数 */
  columns: number;
}>;

/** 已补全默认值的单元格布局策略 */
export type CanonicalTableCellLayout = Readonly<{
  /** 单元格四边内边距 */
  padding: Readonly<BoundsInsets>;
  /** 内容区横向对齐方式 */
  horizontalAlign: TableHorizontalAlignment;
  /** 内容区纵向对齐方式 */
  verticalAlign: TableVerticalAlignment;
  /** 是否请求按内容区宽度约束重排 */
  wrap: boolean;
  /** 内容缩放适配策略 */
  fit: TableCellFit;
  /** 内容溢出处理策略 */
  overflow: TableCellOverflow;
  /** 可选单元格四边边框候选 */
  borders?: DeepReadonly<IRTableCellBorders>;
}>;

/** 规范化后的表格单元格 */
export type SemanticTableCell = Readonly<{
  /** 可选稳定单元格标识 */
  id?: string;
  /** 可选所属行标识 */
  rowId?: string;
  /** 可选所属列标识 */
  columnId?: string;
  /** 起始行的规范下标 */
  rowIndex: number;
  /** 起始列的规范下标 */
  columnIndex: number;
  /** 单元格所属语义区域 */
  location: TableCellLocation;
  /** 单元格语义角色列表 */
  roles: ReadonlyArray<TableCellRole>;
  /** 单元格标量值或直接内容载荷 */
  payload: DeepReadonly<IRTableCellPayload>;
  /** 已补全默认值的矩形跨度 */
  span: CanonicalTableCellSpan;
  /** 已补全默认值的布局策略 */
  layout: CanonicalTableCellLayout;
  /** 可选最小数据或结构来源信息 */
  source?: TableCellSource;
}>;

/** 所有表格结构统一输出的规范语义模型 */
export type SemanticTableModel = Readonly<{
  /** 规范化后的行集合 */
  rows: ReadonlyArray<SemanticTableRow>;
  /** 规范化后的列集合 */
  columns: ReadonlyArray<SemanticTableColumn>;
  /** 规范化后的单元格集合 */
  cells: ReadonlyArray<SemanticTableCell>;
}>;

/** 格式化器与呈现器共用的最小只读单元格上下文 */
export type TableCellContext = Readonly<{
  /** 可选稳定单元格标识 */
  cellId?: string;
  /** 可选所属行标识 */
  rowId?: string;
  /** 可选所属列标识 */
  columnId?: string;
  /** 规范行下标 */
  rowIndex: number;
  /** 规范列下标 */
  columnIndex: number;
  /** 单元格所属语义区域 */
  location: TableCellLocation;
  /** 单元格语义角色列表 */
  roles: ReadonlyArray<TableCellRole>;
  /** 可选最小来源信息 */
  source?: TableCellSource;
}>;

/** 经格式化阶段处理后的单元格结果 */
export type FormattedTableCell =
  | Readonly<{
      /** 标量值单元格判别字段 */
      kind: 'value';
      /** 对应语义单元格的可选标识 */
      cellId?: string;
      /** 格式化前的原始标量值 */
      rawValue: IRDataScalarValue;
      /** 格式化后供呈现的展示标量值 */
      value: IRDataScalarValue;
      /** 实际执行的格式化器名称 */
      formatterName: string;
    }>
  | Readonly<{
      /** 直接内容单元格判别字段 */
      kind: 'content';
      /** 对应语义单元格的可选标识 */
      cellId?: string;
      /** 独立且递归冻结的 Core 子节点 */
      content: IRChild;
    }>;

/** 保留规范身份与顺序的格式化阶段表格模型 */
export type FormattedTableModel = Readonly<{
  /** 输入的规范语义模型 */
  semantic: SemanticTableModel;
  /** 与语义单元格等长且同序的格式化结果列表 */
  cells: ReadonlyArray<FormattedTableCell>;
}>;

/** 已转为 Core 内容并保留能力溯源的呈现阶段单元格 */
export type PresentedTableCell =
  | Readonly<{
      /** 标量值单元格判别字段 */
      kind: 'value';
      /** 对应语义单元格的可选标识 */
      cellId?: string;
      /** 格式化前的原始标量值 */
      rawValue: IRDataScalarValue;
      /** 格式化后的展示标量值 */
      value: IRDataScalarValue;
      /** 实际执行的格式化器名称 */
      formatterName: string;
      /** 实际执行的呈现器名称 */
      presentationName: string;
      /** 独立且递归冻结的最终单元格外观 */
      appearance: DeepReadonly<IRTableCellAppearance>;
      /** 独立且递归冻结的 Core 子节点内容 */
      content: IRChild;
    }>
  | Readonly<{
      /** 直接内容单元格判别字段 */
      kind: 'content';
      /** 对应语义单元格的可选标识 */
      cellId?: string;
      /** 独立且递归冻结的最终单元格外观 */
      appearance: DeepReadonly<IRTableCellAppearance>;
      /** 独立且递归冻结的 Core 子节点内容 */
      content: IRChild;
    }>;

/** 保留规范身份与顺序的呈现阶段表格模型 */
export type PresentedTableModel = Readonly<{
  /** 与格式化阶段共享的同一只读规范语义模型引用 */
  semantic: SemanticTableModel;
  /** 与语义单元格等长且同序的呈现结果列表 */
  cells: ReadonlyArray<PresentedTableCell>;
}>;
