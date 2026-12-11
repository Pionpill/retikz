import type {
  CompositeCompileChild,
  LayoutChildResult,
  CompositeCompileContext,
  CompositeCompileResult,
} from '@retikz/core';

import { compileCells, measureCell } from '../_cell';
import type { CellPlacement, MeasuredCell } from '../_cell';
import { measureCollectionIndex } from '../_index';
import { resolveMatrix } from './resolve';
import type { IRMatrix } from './schema';

/**
 * 将矩阵声明编译为共享行列轨道的矩形网格布局，并生成可选的行列外侧索引与整体标签装饰
 *
 * @param node 矩阵组件的声明对象
 * @param context 复合组件编译上下文，提供布局测量、结果回放与作用域创建能力
 * @returns 包含矩阵整体边界尺寸与编译后子图元的复合编译结果
 */
export const compileMatrix = (node: IRMatrix, context: CompositeCompileContext): CompositeCompileResult => {
  const {
    namespace: _namespace,
    type: _type,
    items,
    layout,
    index,
    defaultCell,
    label,
    ...scope
  } = resolveMatrix(node);
  void _namespace;
  void _type;
  const rows = items.length,
    columns = items[0]?.length ?? 0;
  if (rows === 0 || columns === 0)
    return compileCells([], { width: 0, height: 0, scope, decoration: { label, style: defaultCell?.style } }, context);

  // 每个单元格只测量一次，取各列最大宽度与各行最大高度作为共享轨道尺寸，并复用测量结果
  const widths = Array<number>(columns).fill(0),
    heights = Array<number>(rows).fill(0);
  const measured: Array<Array<MeasuredCell>> = [];

  for (let r = 0; r < rows; r++) {
    const row: Array<MeasuredCell> = [];

    for (let c = 0; c < columns; c++) {
      const cell = measureCell(items[r][c], context, scope);
      row.push(cell);
      widths[c] = Math.max(widths[c], cell.width);
      heights[r] = Math.max(heights[r], cell.height);
    }

    measured.push(row);
  }

  // 测量行列索引并计算侧边预留宽度或高度；空标签保留占位，仅存在可见标签时追加索引与网格的间距
  const axisResults: { row: Array<LayoutChildResult | undefined>; column: Array<LayoutChildResult | undefined> } = {
    row: [],
    column: [],
  };
  const strips = { row: 0, column: 0 };

  for (const axis of ['row', 'column'] as const) {
    const options = index[axis];
    if (!options) continue;

    let visible = false;

    for (let i = 0; i < (axis === 'row' ? rows : columns); i++) {
      const result = measureCollectionIndex(options, i, scope, context);
      if (result === undefined) {
        axisResults[axis].push(undefined);
        continue;
      }

      axisResults[axis].push(result);
      visible = true;
      strips[axis] = Math.max(strips[axis], axis === 'row' ? result.slotSize.width : result.slotSize.height);
    }

    if (visible) strips[axis] += axis === 'row' ? layout.gap.column : layout.gap.row;
  }

  // 汇总轨道与间距得到网格本体尺寸；前置索引预留空间转为网格起始偏移
  const gridWidth = widths.reduce((sum, value) => sum + value, 0) + (columns - 1) * layout.gap.column;
  const gridHeight = heights.reduce((sum, value) => sum + value, 0) + (rows - 1) * layout.gap.row;
  const xOffset = index.row && index.row.position === 'before' ? strips.row : 0;
  const yOffset = index.column && index.column.position === 'before' ? strips.column : 0;
  const cells: Array<CellPlacement> = [],
    extra: Array<CompositeCompileChild> = [];
  let y = yOffset;

  // 按共享轨道排布单元格；显式指定宽高的单元格保留自身测量尺寸，其余单元格铺满所在轨道
  for (let r = 0; r < rows; r++) {
    let x = xOffset;

    for (let c = 0; c < columns; c++) {
      const cell = measured[r][c];
      cells.push({
        measured: cell,
        x,
        y,
        width: typeof cell.cell.layout.width === 'number' ? cell.width : widths[c],
        height: typeof cell.cell.layout.height === 'number' ? cell.height : heights[r],
        role: 'matrix-cell',
      });
      x += widths[c] + layout.gap.column;
    }

    y += heights[r] + layout.gap.row;
  }

  // 将行列索引居中对齐到对应轨道的侧边区域，扣除测量边界偏移后直接回放结果
  for (const axis of ['row', 'column'] as const) {
    const options = index[axis];
    if (!options) continue;

    const rowAxis = axis === 'row';
    const tracks = rowAxis ? heights : widths;
    const stripSize = strips[axis] - (rowAxis ? layout.gap.column : layout.gap.row);
    const stripPosition =
      options.position === 'before' ? 0 : rowAxis ? gridWidth + layout.gap.column : gridHeight + layout.gap.row;
    let cursor = rowAxis ? yOffset : xOffset;

    for (let i = 0; i < tracks.length; i++) {
      const result = axisResults[axis][i];
      if (result)
        extra.push(
          context.replay(result, {
            transforms: [
              {
                kind: 'translate',
                x:
                  (rowAxis ? stripPosition + stripSize / 2 : cursor + tracks[i] / 2) -
                  result.slotSize.width / 2 -
                  result.allocationBounds.x,
                y:
                  (rowAxis ? cursor + tracks[i] / 2 : stripPosition + stripSize / 2) -
                  result.slotSize.height / 2 -
                  result.allocationBounds.y,
              },
            ],
          }),
        );

      cursor += tracks[i] + (rowAxis ? layout.gap.row : layout.gap.column);
    }
  }

  // 汇总单元格、索引与整体标签装饰，矩阵总尺寸包含两轴索引预留区域
  return compileCells(
    cells,
    {
      width: gridWidth + strips.row,
      height: gridHeight + strips.column,
      scope,
      extra,
      decoration: { label, style: defaultCell?.style },
    },
    context,
  );
};
