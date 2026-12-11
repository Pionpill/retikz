import type { IRChild } from '@retikz/core';
import type { IRDataScalarValue } from '@retikz/data';
import type { IRManualTableCell, IRTableFormatterRef, IRTablePresentationRef, TableRowKind } from '@retikz/table';
import type { FC, ReactNode } from 'react';

type ManualTableCellObject = Extract<IRManualTableCell, object>;

type CellSharedProps = Omit<ManualTableCellObject, 'value' | 'content' | 'presentation'>;

type CellValueProps = {
  /** 作为标量值载荷写入单元格的 JSON 标量 */
  value: IRDataScalarValue;
  /** 标量值载荷使用的可选格式化器引用 */
  formatter?: IRTableFormatterRef;
  /** 标量值载荷使用的可选呈现器引用 */
  presentation?: IRTablePresentationRef;
  /** 使用 `value` 时与 `content` 互斥 */
  content?: never;
  /** 使用 `value` 时与 `children` 互斥 */
  children?: never;
};

type CellContentProps = {
  /** 作为直接内容载荷写入单元格的 Core 子节点 */
  content: IRChild;
  /** 使用 `content` 时与 `value` 互斥 */
  value?: never;
  /** 使用 `content` 时与 `presentation` 互斥 */
  presentation?: never;
  /** 使用 `content` 时与 `formatter` 互斥 */
  formatter?: never;
  /** 使用 `content` 时与 `children` 互斥 */
  children?: never;
};

type CellChildrenProps = {
  /** 作为标量值载荷写入单元格的 JSON 标量文本或数值子节点 */
  children: IRDataScalarValue;
  /** 标量值载荷使用的可选呈现器引用 */
  presentation?: IRTablePresentationRef;
  /** 标量值载荷使用的可选格式化器引用 */
  formatter?: IRTableFormatterRef;
  /** 使用 `children` 时与 `value` 互斥 */
  value?: never;
  /** 使用 `children` 时与 `content` 互斥 */
  content?: never;
};

/** `<Cell>` 单元格声明组件的属性，支持通过 `value`、`children` 或 `content` 三选一声明载荷 */
export type CellProps = CellSharedProps & (CellValueProps | CellContentProps | CellChildrenProps);

/** 在 `<ManualTable>` 的 `<Row>` 内声明单个单元格 */
export const Cell: FC<CellProps> = () => null;

/** `<Row>` 行声明组件的属性 */
export type RowProps = {
  /** 可选的行语义类型，省略时默认为表体行 */
  kind?: TableRowKind;
  /** 按声明顺序排列的 `<Cell>` 子节点 */
  children?: ReactNode;
};

/** 在 `<ManualTable>` 内声明单行单元格容器 */
export const Row: FC<RowProps> = () => null;
