import type {
  FormattedTableCell,
  FormattedTableModel,
  PresentedTableCell,
  PresentedTableModel,
  SemanticTableCell,
  TableCellContext,
} from '../../contract';
import { RetikzTableError } from '../../error';
import { resolveCellPresentationRegistry } from '../../providers';
import { TableCellPayloadKind, BuiltinTableCellPresentation } from '../../schemas';
import { deepFreeze } from '../../shared';
import { applyTableCellContentStyle, presentCellValue } from './present';
import type { PresentTableOptions, InputTableCellPresentation } from './types';

/** 从规范单元格构造独立且递归冻结的呈现上下文 */
const presentationContextOf = (cell: SemanticTableCell): TableCellContext =>
  deepFreeze({
    ...(cell.id === undefined ? {} : { cellId: cell.id }),
    ...(cell.rowId === undefined ? {} : { rowId: cell.rowId }),
    ...(cell.columnId === undefined ? {} : { columnId: cell.columnId }),
    rowIndex: cell.rowIndex,
    columnIndex: cell.columnIndex,
    location: cell.location,
    roles: [...cell.roles],
    ...(cell.source === undefined ? {} : { source: { ...cell.source } }),
  });

/** 根据格式化单元格与语义单元格构造默认呈现载体 */
const defaultCarrierOf = (formatted: FormattedTableCell, semantic: SemanticTableCell): InputTableCellPresentation => {
  const appearance = structuredClone({
    ...(semantic.layout.borders === undefined ? {} : { borders: semantic.layout.borders }),
  });
  if (formatted.kind === TableCellPayloadKind.Content) {
    return deepFreeze({
      kind: TableCellPayloadKind.Content,
      ...(formatted.cellId === undefined ? {} : { cellId: formatted.cellId }),
      appearance,
    });
  }

  if (semantic.payload.kind !== TableCellPayloadKind.Value) {
    const cellLabel = formatted.cellId ?? `${semantic.rowIndex}:${semantic.columnIndex}`;
    throw new RetikzTableError(`table: presentation Cell "${cellLabel}" kind differs from semantic model`);
  }

  return deepFreeze({
    kind: TableCellPayloadKind.Value,
    ...(formatted.cellId === undefined ? {} : { cellId: formatted.cellId }),
    presentation: structuredClone(semantic.payload.presentation ?? { name: BuiltinTableCellPresentation.Text }),
    appearance,
  });
};

/** 校验外部传入的呈现载体与格式化及语义单元格的数量、标识和载荷类型一致 */
const resolvePresentationCarriers = (
  model: FormattedTableModel,
  cells: PresentTableOptions['cells'],
): ReadonlyArray<InputTableCellPresentation> => {
  if (model.semantic.cells.length !== model.cells.length) {
    throw new RetikzTableError('table: presentation Cell count differs from semantic model');
  }

  if (cells !== undefined && cells.length !== model.cells.length) {
    throw new RetikzTableError('table: presentation carrier Cell count differs from formatted model');
  }

  return deepFreeze(
    model.cells.map((formatted, index) => {
      const semantic = model.semantic.cells[index];
      if (semantic.id !== formatted.cellId || semantic.payload.kind !== formatted.kind) {
        throw new RetikzTableError(`table: presentation Cell ${index} identity differs from formatted model`);
      }

      const carrier = cells === undefined ? defaultCarrierOf(formatted, semantic) : structuredClone(cells[index]);
      if (carrier.cellId !== formatted.cellId) {
        throw new RetikzTableError(`table: presentation carrier Cell ${index} identity differs from formatted model`);
      }

      if (carrier.kind !== formatted.kind) {
        throw new RetikzTableError(`table: presentation carrier Cell ${index} kind differs from formatted model`);
      }

      return carrier;
    }),
  );
};

/**
 * 将格式化阶段的表格模型逐单元格转换为 Core 内容节点并生成呈现阶段模型
 *
 * @param model 格式化阶段表格模型
 * @param options 可选的呈现载体列表与自定义呈现器定义
 * @returns 保留规范语义模型与单元格顺序的只读呈现模型
 * @throws {RetikzTableError} 当载体与单元格数量、标识或类型不匹配，或呈现器执行失败时抛出
 */
export const presentTable = (model: FormattedTableModel, options: PresentTableOptions = {}): PresentedTableModel => {
  const registry = resolveCellPresentationRegistry(options.presentationDefinitions);
  const carriers = resolvePresentationCarriers(model, options.cells);
  const cells: ReadonlyArray<PresentedTableCell> = model.cells.map((formatted, index) => {
    const semantic = model.semantic.cells[index];
    const carrier = carriers[index];
    if (formatted.kind === TableCellPayloadKind.Content && carrier.kind === TableCellPayloadKind.Content) {
      // 拷贝内容副本以解除只读投影
      const content = applyTableCellContentStyle(structuredClone(formatted.content), carrier.appearance.content);
      return {
        kind: TableCellPayloadKind.Content,
        ...(formatted.cellId === undefined ? {} : { cellId: formatted.cellId }),
        appearance: carrier.appearance,
        content,
      };
    }

    if (
      formatted.kind !== TableCellPayloadKind.Value ||
      carrier.kind !== TableCellPayloadKind.Value ||
      semantic.payload.kind !== TableCellPayloadKind.Value
    ) {
      throw new RetikzTableError(`table: presentation Cell ${index} kind differs from formatted model`);
    }

    const appearance = carrier.appearance;
    const content = applyTableCellContentStyle(
      presentCellValue(
        deepFreeze({
          rawValue: formatted.rawValue,
          value: formatted.value,
          context: presentationContextOf(semantic),
          appearance,
        }),
        carrier.presentation,
        registry,
      ),
      appearance.content,
    );

    return {
      kind: TableCellPayloadKind.Value,
      ...(formatted.cellId === undefined ? {} : { cellId: formatted.cellId }),
      rawValue: formatted.rawValue,
      value: formatted.value,
      formatterName: formatted.formatterName,
      presentationName: carrier.presentation.name,
      appearance,
      content,
    };
  });

  return deepFreeze({ semantic: model.semantic, cells });
};
