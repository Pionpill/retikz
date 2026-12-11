import type { IRChild } from '@retikz/core';

import type {
  AnyCellFormatterDefinition,
  FormattedTableCell,
  FormattedTableModel,
  SemanticTableCell,
  SemanticTableModel,
  TableCellContext,
} from '../contract';
import { RetikzTableError } from '../error';
import { requireCellFormatterDefinition, resolveCellFormatterRegistry } from '../providers';
import { TableCellPayloadKind } from '../schemas';
import { deepFreeze } from '../shared';
import type { TableCellPlanResolution } from './rule';

const errorMessageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** 将单个规范单元格转换为格式化阶段结果 */
const formatCell = (
  cell: SemanticTableCell,
  plan: TableCellPlanResolution,
  registry: ReadonlyMap<string, AnyCellFormatterDefinition>,
): FormattedTableCell => {
  // 从规范单元格构造独立且递归冻结的格式化上下文
  const formatterContextOf = (sourceCell: SemanticTableCell): TableCellContext =>
    deepFreeze({
      ...(sourceCell.id === undefined ? {} : { cellId: sourceCell.id }),
      ...(sourceCell.rowId === undefined ? {} : { rowId: sourceCell.rowId }),
      ...(sourceCell.columnId === undefined ? {} : { columnId: sourceCell.columnId }),
      rowIndex: sourceCell.rowIndex,
      columnIndex: sourceCell.columnIndex,
      location: sourceCell.location,
      roles: [...sourceCell.roles],
      ...(sourceCell.source === undefined ? {} : { source: { ...sourceCell.source } }),
    });

  const parsedPayload = cell.payload;
  if (parsedPayload.kind === TableCellPayloadKind.Content) {
    return deepFreeze({
      kind: TableCellPayloadKind.Content,
      ...(cell.id === undefined ? {} : { cellId: cell.id }),
      // 拷贝内容副本以解除语义模型的只读投影
      content: structuredClone(parsedPayload.content) as IRChild,
    });
  }

  const cellLabel = cell.id === undefined ? `${cell.rowIndex}:${cell.columnIndex}` : `"${cell.id}"`;
  if (plan.kind !== TableCellPayloadKind.Value) {
    throw new RetikzTableError(`table: formatter plan for Cell ${cellLabel} kind differs`);
  }

  const name = plan.formatter.name;
  const prefix = `table: formatter "${name}" for cell ${cellLabel}`;

  try {
    const definition = requireCellFormatterDefinition(name, registry);
    const parsedOptions = deepFreeze(definition.optionsSchema.parse(plan.formatter.options ?? {}));
    const context = formatterContextOf(cell);
    const value = definition.format({ value: parsedPayload.value, context }, parsedOptions as never);

    return deepFreeze({
      kind: TableCellPayloadKind.Value,
      ...(cell.id === undefined ? {} : { cellId: cell.id }),
      rawValue: parsedPayload.value,
      value,
      formatterName: name,
    });
  } catch (error) {
    throw new RetikzTableError(`${prefix}: ${errorMessageOf(error)}`, { cause: error });
  }
};

/** 格式化阶段消费的单元格计划与自定义格式化器选项 */
type FormatTableOptions = Readonly<{
  /** 与规范单元格等长且同序的单元格计划列表，显式标识须逐项一致 */
  cells: ReadonlyArray<TableCellPlanResolution>;
  /** 自定义单元格格式化器定义列表 */
  formatterDefinitions?: ReadonlyArray<AnyCellFormatterDefinition>;
}>;

/**
 * 按单元格计划格式化表格标量值并生成格式化阶段模型
 *
 * @param model 规范语义表格模型
 * @param options 对齐的单元格计划与可选自定义格式化器定义
 * @returns 保留原始语义模型与单元格顺序的只读格式化模型
 * @throws {RetikzTableError} 当计划与单元格数量、标识或载荷类型不匹配，或格式化器执行失败时抛出
 */
export const formatTable = (model: SemanticTableModel, options: FormatTableOptions): FormattedTableModel => {
  // 校验单元格计划与规范单元格的数量、标识及载荷类型逐项对齐
  const assertPlanAlignment = (
    sourceModel: SemanticTableModel,
    plans: ReadonlyArray<TableCellPlanResolution>,
  ): void => {
    if (sourceModel.cells.length !== plans.length)
      throw new RetikzTableError('table: formatter plan Cell count differs from semantic model');

    sourceModel.cells.forEach((cell, index) => {
      const plan = plans[index];
      if (plan.cellId !== cell.id) throw new RetikzTableError(`table: formatter plan Cell ${index} identity differs`);
      if (plan.kind !== cell.payload.kind)
        throw new RetikzTableError(`table: formatter plan Cell ${index} kind differs`);
    });
  };

  assertPlanAlignment(model, options.cells);
  const semantic = deepFreeze(structuredClone(model));
  const registry = resolveCellFormatterRegistry(options.formatterDefinitions);
  const cells = Object.freeze(semantic.cells.map((cell, index) => formatCell(cell, options.cells[index], registry)));

  return Object.freeze({ semantic, cells });
};
