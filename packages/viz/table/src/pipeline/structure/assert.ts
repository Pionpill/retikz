import type { TableStructureContext, TableStructureOutput } from '../../contract/structure';
import { RetikzTableError } from '../../error';
import type { IRManualTableStructure } from '../../schemas';
import { TableCellLocation, TableCellRole, TableRowKind } from '../../schemas';
import { TableCellSourceKind } from '../../shared';

type TableStructureValidationSource = Readonly<{
  kind: string;
  manualRows?: IRManualTableStructure['rows'];
}>;

const assertUniqueIds = (owner: string, values: ReadonlyArray<{ id?: string }>): void => {
  const ids = new Set<string>();

  for (const value of values) {
    if (value.id === undefined) continue;
    if (ids.has(value.id)) throw new RetikzTableError(`duplicate ${owner} id "${value.id}"`);
    ids.add(value.id);
  }
};

/**
 * 校验表格结构定义产出的行列标识唯一性、坐标范围、来源一致性与跨度不重叠约束
 *
 * @param output 结构定义生成的声明式行列与单元格输出
 * @param source 结构类型及手工表格原始矩阵元数据
 * @param context 结构构建阶段的数据访问上下文
 * @throws {RetikzTableError} 当标识重复、越界、来源不合法、跨度跨行类型或单元格重叠时抛出
 */
export const assertTableStructureOutput = (
  output: TableStructureOutput,
  source: TableStructureValidationSource,
  context: TableStructureContext,
): void => {
  assertUniqueIds('row', output.rows);
  assertUniqueIds('column', output.columns);

  const occupancy = Array.from({ length: output.rows.length }, () =>
    Array.from<{ cellIndex: number; cellId?: string } | undefined>({ length: output.columns.length }),
  );
  const sourceIndices = new Set(context.data?.sourceIndices ?? []);

  for (const [rowIndex, row] of output.rows.entries()) {
    const rowLabel = row.id === undefined ? `at index ${rowIndex}` : `"${row.id}"`;
    if (row.kind === TableRowKind.ColumnHeader && row.sourceIndex !== undefined) {
      throw new RetikzTableError(`columnHeader row ${rowLabel} cannot declare sourceIndex`);
    }

    if (row.kind === TableRowKind.Body && row.sourceIndex !== undefined && !sourceIndices.has(row.sourceIndex)) {
      throw new RetikzTableError(`body row ${rowLabel} references unknown sourceIndex ${row.sourceIndex}`);
    }
  }

  for (const [cellIndex, cell] of output.cells.entries()) {
    const cellLabel = cell.id === undefined ? `at index ${cellIndex}` : `"${cell.id}"`;
    if (cell.row >= output.rows.length) throw new RetikzTableError(`Cell ${cellLabel} row ${cell.row} is out of range`);
    if (cell.column >= output.columns.length) {
      throw new RetikzTableError(`Cell ${cellLabel} column ${cell.column} is out of range`);
    }

    const row = output.rows[cell.row];
    const isHeader = row.kind === TableRowKind.ColumnHeader;
    const expectedLocation = isHeader ? TableCellLocation.ColumnHeader : TableCellLocation.Body;
    const expectedRole = isHeader ? TableCellRole.ColumnHeader : TableCellRole.Data;
    if (cell.location !== expectedLocation || cell.roles.length !== 1 || cell.roles[0] !== expectedRole) {
      throw new RetikzTableError(`Cell ${cellLabel} location/roles do not match row kind "${row.kind}"`);
    }

    if (cell.source?.kind === TableCellSourceKind.Manual) {
      if (source.manualRows === undefined)
        throw new RetikzTableError(`Cell ${cellLabel} uses manual source outside manual structure`);
      if (cell.source.row >= source.manualRows.length || cell.source.column >= source.manualRows[0].length) {
        throw new RetikzTableError(
          `Cell ${cellLabel} manual source (${cell.source.row}, ${cell.source.column}) is out of range`,
        );
      }

      const sourceEntry = source.manualRows[cell.source.row][cell.source.column];
      if (sourceEntry === null) {
        throw new RetikzTableError(
          `Cell ${cellLabel} manual source (${cell.source.row}, ${cell.source.column}) does not reference a Cell entry`,
        );
      }

      if (cell.source.row !== cell.row || cell.source.column !== cell.column) {
        throw new RetikzTableError(`Cell ${cellLabel} manual source must match its canonical coordinates`);
      }
    }

    if (cell.source?.kind === TableCellSourceKind.Field) {
      if (context.data === undefined)
        throw new RetikzTableError(`Cell ${cellLabel} field source requires data context`);
      if (cell.location !== TableCellLocation.Body)
        throw new RetikzTableError(`Cell ${cellLabel} field source must be a body Cell`);
      if (cell.source.reference !== context.data.reference) {
        throw new RetikzTableError(`Cell ${cellLabel} field source reference does not match Table data reference`);
      }

      if (!sourceIndices.has(cell.source.sourceIndex)) {
        throw new RetikzTableError(`Cell ${cellLabel} field sourceIndex ${cell.source.sourceIndex} is unknown`);
      }
    }

    if (cell.source?.kind === TableCellSourceKind.Generated && cell.source.structureKind !== source.kind) {
      throw new RetikzTableError(`Cell ${cellLabel} generated source must match structure kind "${source.kind}"`);
    }

    const rowSpan = cell.span?.rows ?? 1;
    const columnSpan = cell.span?.columns ?? 1;
    if (cell.row + rowSpan > output.rows.length || cell.column + columnSpan > output.columns.length) {
      throw new RetikzTableError(`Cell ${cellLabel} span range is out of bounds`);
    }

    for (let rowIndex = cell.row; rowIndex < cell.row + rowSpan; rowIndex += 1) {
      if (output.rows[rowIndex].kind !== row.kind) {
        throw new RetikzTableError(`Cell ${cellLabel} span crosses row kind at row ${rowIndex}`);
      }

      for (let columnIndex = cell.column; columnIndex < cell.column + columnSpan; columnIndex += 1) {
        const occupied = occupancy[rowIndex][columnIndex];
        if (occupied !== undefined) {
          throw new RetikzTableError(
            `Cell ${cellLabel} overlaps Cell ${occupied.cellId === undefined ? `at index ${occupied.cellIndex}` : `"${occupied.cellId}"`} at (${rowIndex}, ${columnIndex})`,
          );
        }

        occupancy[rowIndex][columnIndex] = {
          cellIndex,
          ...(cell.id === undefined ? {} : { cellId: cell.id }),
        };
      }
    }
  }

  assertUniqueIds('cell', output.cells);
};
