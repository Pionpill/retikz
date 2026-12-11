import type { IRManualTableCell, InputManualTableConfig } from '@retikz/table';
import { TableRowKind } from '@retikz/table';
import type { ReactElement, ReactNode } from 'react';
import { isValidElement } from 'react';

import { RetikzTableReactError } from '../error';
import { visitTableChildren } from './child-traversal';
import type { CellProps } from './manual-markers';
import { Cell } from './manual-markers';
import type { RowProps } from './manual-markers';
import { Row } from './manual-markers';

/** 收集 `<ManualTable>` 子节点后交给手工表格构造器的矩形结构输入 */
type InputManualStructure = Pick<InputManualTableConfig, 'rows' | 'rowKinds'>;

/** 判断节点是否为 `<Cell>` 声明标记 */
const isCellElement = (child: ReactNode): child is ReactElement<CellProps, typeof Cell> =>
  isValidElement(child) && child.type === Cell;

/** 将单个 `<Cell>` 声明元素转换为手工表格单元格 IR */
const buildCell = (element: ReactElement<CellProps, typeof Cell>): IRManualTableCell => {
  const { children, value, content, formatter, presentation, ...fields } = element.props;
  if (content !== undefined) {
    return {
      ...fields,
      content,
    };
  }

  return {
    ...fields,
    value: value === undefined ? children : value,
    ...(formatter === undefined ? {} : { formatter }),
    ...(presentation === undefined ? {} : { presentation }),
  };
};

/**
 * 从 `<Row>` 与 `<Cell>` 子节点构造手工表格所需的矩形行矩阵与行语义类型
 *
 * @param children 传给 `<ManualTable>` 的 React 子节点
 * @returns 等宽矩形单元格矩阵及可选的逐行语义类型列表
 * @throws {RetikzTableReactError} 当子节点类型不合法、跨度非法、跨行类型、重叠或未声明任何单元格时抛出
 */
export const buildManualStructure = (children: ReactNode): InputManualStructure => {
  // 判断节点是否为 Row 声明标记
  const isRowElement = (child: ReactNode): child is ReactElement<RowProps, typeof Row> =>
    isValidElement(child) && child.type === Row;

  const rowElements: Array<ReactElement<RowProps, typeof Row>> = [];
  visitTableChildren(children, child => {
    if (!isRowElement(child)) {
      throw new RetikzTableReactError('table react: ManualTable children only accept Row');
    }

    rowElements.push(child);
  });
  if (rowElements.length === 0)
    throw new RetikzTableReactError('table react: ManualTable children require at least one Row');

  const hasExplicitRowKind = rowElements.some(rowElement => rowElement.props.kind !== undefined);
  const rowKinds: Array<TableRowKind> = rowElements.map(rowElement => rowElement.props.kind ?? TableRowKind.Body);
  const occupancy = Array.from({ length: rowElements.length }, () => [] as Array<boolean>);
  const entries: Array<{ row: number; column: number; cell: IRManualTableCell }> = [];
  let columnCount = 0;
  rowElements.forEach((rowElement, rowIndex) => {
    const { children: rowChildren } = rowElement.props;

    const rowCells: Array<ReactElement<CellProps, typeof Cell>> = [];
    visitTableChildren(rowChildren, child => {
      if (!isCellElement(child)) {
        throw new RetikzTableReactError('table react: Row children only accept Cell');
      }

      rowCells.push(child);
    });

    rowCells.forEach(cell => {
      let columnIndex = 0;

      while (occupancy[rowIndex][columnIndex]) columnIndex += 1;
      const rowSpan = cell.props.span?.rows ?? 1;
      const columnSpan = cell.props.span?.columns ?? 1;
      if (!Number.isInteger(rowSpan) || rowSpan <= 0 || !Number.isInteger(columnSpan) || columnSpan <= 0) {
        throw new RetikzTableReactError(
          `table react: Cell at row ${rowIndex}, column ${columnIndex} span must be positive integers`,
        );
      }

      if (rowIndex + rowSpan > rowElements.length) {
        throw new RetikzTableReactError(
          `table react: Cell at row ${rowIndex}, column ${columnIndex} span is out of bounds`,
        );
      }

      for (let occupiedRow = rowIndex; occupiedRow < rowIndex + rowSpan; occupiedRow += 1) {
        if (rowKinds[occupiedRow] !== rowKinds[rowIndex]) {
          throw new RetikzTableReactError(
            `table react: Cell at row ${rowIndex}, column ${columnIndex} span crosses row kind`,
          );
        }

        for (let occupiedColumn = columnIndex; occupiedColumn < columnIndex + columnSpan; occupiedColumn += 1) {
          if (occupancy[occupiedRow][occupiedColumn]) {
            throw new RetikzTableReactError(
              `table react: Cell at row ${rowIndex}, column ${columnIndex} span overlaps an occupied slot`,
            );
          }
        }
      }

      for (let occupiedRow = rowIndex; occupiedRow < rowIndex + rowSpan; occupiedRow += 1) {
        for (let occupiedColumn = columnIndex; occupiedColumn < columnIndex + columnSpan; occupiedColumn += 1) {
          occupancy[occupiedRow][occupiedColumn] = true;
        }
      }

      entries.push({ row: rowIndex, column: columnIndex, cell: buildCell(cell) });
      columnCount = Math.max(columnCount, columnIndex + columnSpan);
    });
  });

  if (entries.length === 0) {
    throw new RetikzTableReactError(
      'table react: ManualTable Row children require at least one Cell to infer column count',
    );
  }

  const rows = Array.from({ length: rowElements.length }, () =>
    Array.from<IRManualTableCell | null>({ length: columnCount }).fill(null),
  );

  for (const entry of entries) rows[entry.row][entry.column] = entry.cell;

  return {
    rows,
    ...(hasExplicitRowKind ? { rowKinds } : {}),
  };
};
