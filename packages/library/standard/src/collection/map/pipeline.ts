import type { CompositeCompileContext, CompositeCompileResult } from '@retikz/core';

import { compileCells, measureCell } from '../_cell';
import type { CellPlacement } from '../_cell';
import { resolveMap } from './resolve';
import type { IRMap } from './schema';

/**
 * 将键值映射声明编译为两列对齐的核心绘图结果
 * @description 会先规范化输入并对所有键格与值格各测量一次，再分别取键列与值列的最大宽度对齐两列，每行按该行键格与值格的较大高度排布；未显式指定固定尺寸的单元格会延展至对应列宽或行高，最终下沉为核心图元
 * @param node 待编译的键值映射 IR 节点
 * @param context 核心复合组件编译上下文，用于测量内容与构建下沉图元
 * @returns 包含两列单元格、外框装饰与整体占用尺寸的编译结果
 */
export const compileMap = (node: IRMap, context: CompositeCompileContext): CompositeCompileResult => {
  const { namespace: _namespace, type: _type, entries, defaultCell, layout, label, ...scope } = resolveMap(node);
  void _namespace;
  void _type;
  if (entries.length === 0)
    return compileCells([], { width: 0, height: 0, scope, decoration: { label, style: defaultCell?.style } }, context);

  const measured = entries.flatMap(entry => [entry.key, entry.value]).map(cell => measureCell(cell, context, scope));
  const { keyWidth, valueWidth } = measured.reduce(
    (widths, cell, index) => {
      if (index % 2 === 0) widths.keyWidth = Math.max(widths.keyWidth, cell.width);
      else widths.valueWidth = Math.max(widths.valueWidth, cell.width);
      return widths;
    },
    { keyWidth: 0, valueWidth: 0 },
  );
  const cells: Array<CellPlacement> = [];
  let y = 0;

  for (let index = 0; index < entries.length; index++) {
    const key = measured[index * 2];
    const value = measured[index * 2 + 1];
    const height = Math.max(key.height, value.height);
    cells.push({
      measured: key,
      x: 0,
      y,
      width: typeof key.cell.layout.width === 'number' ? key.width : keyWidth,
      height: typeof key.cell.layout.height === 'number' ? key.height : height,
      role: 'map-key',
    });
    cells.push({
      measured: value,
      x: keyWidth + layout.gap.column,
      y,
      width: typeof value.cell.layout.width === 'number' ? value.width : valueWidth,
      height: typeof value.cell.layout.height === 'number' ? value.height : height,
      role: 'map-value',
    });
    y += height + layout.gap.row;
  }

  return compileCells(
    cells,
    {
      width: keyWidth + layout.gap.column + valueWidth,
      height: y - layout.gap.row,
      scope,
      decoration: { label, style: defaultCell?.style },
    },
    context,
  );
};
