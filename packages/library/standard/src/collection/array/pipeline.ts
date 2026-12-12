import type {
  CompositeCompileChild,
  LayoutChildResult,
  CompositeCompileContext,
  CompositeCompileResult,
} from '@retikz/core';

import { compileCells, measureCell } from '../_cell';
import type { CellPlacement, MeasuredCell } from '../_cell';
import { measureCollectionIndex } from '../_index';
import { resolveArray } from './resolve';
import { ArrayDirection, ArrayIndexPosition } from './schema';
import type { IRArray } from './schema';

/**
 * 将数组声明编译为由单元格与可选索引带组成的核心绘图结果
 * @description 会先规范化输入并对所有单元格及索引标签各测量一次，再沿行或列单轴依次排布。未显式指定固定尺寸或 `'content'` 宽度的单元格会统一采用同类最大测量尺寸，最后将回放后的索引元素与外框标签一并下沉为核心图元
 * @param node 待编译的数组 IR 节点
 * @param context 核心复合组件编译上下文，用于测量内容、回放子结果与构建下沉图元
 * @returns 包含单元格、索引标签、外框装饰与整体占用尺寸的编译结果
 */
export const compileArray = (node: IRArray, context: CompositeCompileContext): CompositeCompileResult => {
  const {
    namespace: _namespace,
    type: _type,
    items,
    defaultCell,
    layout,
    index: indexOptions,
    label,
    ...scope
  } = resolveArray(node);
  void _namespace;
  void _type;
  if (items.length === 0)
    return compileCells([], { width: 0, height: 0, scope, decoration: { label, style: defaultCell?.style } }, context);

  const { direction, gap } = layout;
  const horizontal = direction === ArrayDirection.Row;
  const measured: Array<MeasuredCell> = [];
  let width = 0;
  let height = 0;

  for (const item of items) {
    const cell = measureCell(item, context, scope);
    measured.push(cell);
    width = Math.max(width, cell.width);
    height = Math.max(height, cell.height);
  }

  const indices: Array<LayoutChildResult | undefined> = [];
  let hasIndices = false;
  let indexWidth = 0;
  let indexHeight = 0;
  if (indexOptions) {
    for (let index = 0; index < items.length; index++) {
      const result = measureCollectionIndex(indexOptions, index, scope, context);
      if (result === undefined) {
        indices.push(undefined);
        continue;
      }

      hasIndices = true;
      indices.push(result);
      indexWidth = Math.max(indexWidth, result.slotSize.width);
      indexHeight = Math.max(indexHeight, result.slotSize.height);
    }
  }

  const offset = hasIndices ? (horizontal ? indexHeight : indexWidth) + gap : 0;
  const isBefore = indexOptions && indexOptions.position === ArrayIndexPosition.Before;
  const cellOffset = isBefore ? offset : 0;
  const indexOffset = isBefore ? 0 : (horizontal ? height : width) + gap;
  const extra: Array<CompositeCompileChild> = [];
  let cursor = 0;
  const cells: Array<CellPlacement> = [];

  for (let index = 0; index < measured.length; index++) {
    const value = measured[index];
    const cellWidth =
      typeof value.cell.layout.width === 'number' || value.cell.layout.width === 'content' ? value.width : width;
    const cellHeight = typeof value.cell.layout.height === 'number' ? value.height : height;
    const placed: CellPlacement = {
      measured: value,
      x: horizontal ? cursor : cellOffset,
      y: horizontal ? cellOffset : cursor,
      width: cellWidth,
      height: cellHeight,
      role: 'array-cell',
    };

    const indexResult = indices[index];
    if (indexResult !== undefined)
      extra.push(
        context.replay(indexResult, {
          transforms: [
            {
              kind: 'translate',
              x:
                (horizontal ? cursor + cellWidth / 2 : indexOffset + indexWidth / 2) -
                indexResult.slotSize.width / 2 -
                indexResult.allocationBounds.x,
              y:
                (horizontal ? indexOffset + indexHeight / 2 : cursor + cellHeight / 2) -
                indexResult.slotSize.height / 2 -
                indexResult.allocationBounds.y,
            },
          ],
        }),
      );

    cursor += (horizontal ? cellWidth : cellHeight) + gap;
    cells.push(placed);
  }

  return compileCells(
    cells,
    {
      width: horizontal ? cursor - gap : width + offset,
      height: horizontal ? height + offset : cursor - gap,
      scope,
      extra,
      decoration: { label, style: defaultCell?.style },
    },
    context,
  );
};
