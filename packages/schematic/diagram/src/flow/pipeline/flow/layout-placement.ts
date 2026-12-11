import type { CompositeCompileContext } from '@retikz/core';
import { createGroupBodyAllocation } from '@retikz/graph';
import {
  createFlexLayout,
  createGridLayout,
  FlexLayoutDirection,
  LayoutAlignment,
  LayoutItemKind,
  compileFlexLayout,
  compileGridLayout,
  intrinsicLayoutProposal,
} from '@retikz/layout';
import type { BoundsRect } from '@retikz/math';
import { boundsToRect, mergeBounds, rectToBounds } from '@retikz/math';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import type {
  InputFlowLayoutElement,
  FlowLayoutExecutionContext,
  InputFlowLayoutComputation,
  InputFlowLayoutPlacement,
  FlowLayoutPlacementOutput,
} from '../../contract';
import type { FlowDirection, FlowLayoutAlignment } from '../../shared';

const flexDirection = (direction: FlowDirection) => {
  if (direction === 'right') return FlexLayoutDirection.Row;
  if (direction === 'left') return FlexLayoutDirection.RowReverse;
  if (direction === 'down') return FlexLayoutDirection.Column;

  return FlexLayoutDirection.ColumnReverse;
};

const flexAlignment = (alignment: FlowLayoutAlignment) => {
  if (alignment === 'start') return LayoutAlignment.Start;
  if (alignment === 'end') return LayoutAlignment.End;
  return LayoutAlignment.Center;
};

const placementFailure = (input: InputFlowLayoutPlacement, reason: string, cause?: unknown): never => {
  throw new RetikzDiagramError({
    code: RetikzDiagramErrorCode.FlowMaterializationFailed,
    message: `Flow Layout '${input.layout.id}' could not be placed through Layout ${input.layout.kind}: ${reason}`,
    details: { stage: 'measure', path: [], relatedIds: [input.layout.id], reason },
    cause,
  });
};

type GridCell = Readonly<{ row: number; column: number }>;

type GridPlacements = ReadonlyArray<ReadonlyArray<string | null>> | Readonly<Record<string, GridCell>>;

const isGridPlacementMatrix = (placements: GridPlacements): placements is ReadonlyArray<ReadonlyArray<string | null>> =>
  Array.isArray(placements);

/** 将网格矩阵或按标识映射的两种位置表示统一转换为按子项 `id` 索引的单元格映射 */
const gridCellsById = (placements: GridPlacements): ReadonlyMap<string, GridCell> => {
  if (!isGridPlacementMatrix(placements)) return new Map(Object.entries(placements));

  const cells = new Map<string, { row: number; column: number }>();
  placements.forEach((row, rowIndex) => {
    row.forEach((child, columnIndex) => {
      if (child !== null) cells.set(child, { row: rowIndex, column: columnIndex });
    });
  });

  return cells;
};

/** 计算网格配置在指定轴（行或列）上的总轨道数 */
const gridTrackCount = (
  placements: GridPlacements,
  cellsById: ReadonlyMap<string, GridCell>,
  axis: 'row' | 'column',
) => {
  if (isGridPlacementMatrix(placements)) {
    if (axis === 'row') return placements.length;
    return Math.max(...placements.map(row => row.length));
  }

  return Math.max(...Array.from(cellsById.values(), cell => cell[axis])) + 1;
};

/** 按 `excludeFromBounds` 重新计算容器对外贡献的结构边界，同时保留全部子项的相对位置 */
const projectPlacementBounds = (
  input: InputFlowLayoutPlacement,
  output: FlowLayoutPlacementOutput,
  flow: InputFlowLayoutComputation,
): FlowLayoutPlacementOutput => {
  const excluded = input.layout.excludeFromBounds;
  if (excluded === undefined || excluded.length === 0) return output;

  const findLayout = (elements: ReadonlyArray<InputFlowLayoutElement>): InputFlowLayoutElement | undefined => {
    for (const element of elements) {
      if (element.id === input.layout.id) return element;
      if (element.kind !== 'leaf') {
        const found = findLayout(element.elements);
        if (found !== undefined) return found;
      }
    }

    return undefined;
  };

  const owner = findLayout(flow.elements)!;
  const children = owner.kind === 'leaf' ? [] : owner.elements;
  let contribution: BoundsRect | undefined;

  for (const element of output.elements) {
    if (excluded.includes(element.id)) continue;

    const child = children.find(candidate => candidate.id === element.id)!;
    const margin = child.kind === 'leaf' ? child.margin : { top: 0, right: 0, bottom: 0, left: 0 };
    const bounds = {
      x: element.bounds.x - margin.left,
      y: element.bounds.y - margin.top,
      width: element.bounds.width + margin.left + margin.right,
      height: element.bounds.height + margin.top + margin.bottom,
    };
    contribution =
      contribution === undefined
        ? bounds
        : boundsToRect(mergeBounds(rectToBounds(contribution), rectToBounds(bounds))!);
  }

  const bounds = contribution!;

  return {
    bounds: { ...bounds, x: 0, y: 0 },
    elements: output.elements.map(element => ({
      ...element,
      bounds: { ...element.bounds, x: element.bounds.x - bounds.x, y: element.bounds.y - bounds.y },
    })),
  };
};

/**
 * 构造基于 `@retikz/layout` Flex/Grid 编译器实现的 `placeLayout` 执行上下文
 *
 * @param context 当前复合组件编译上下文
 * @param flow 当前 Flow 布局计算输入（用于读取网格标签预留与已分配宽度）
 * @returns 包含 `placeLayout` 方法的部分执行上下文
 */
export const createFlowLayoutExecutionContext = (
  context: CompositeCompileContext,
  flow: InputFlowLayoutComputation,
): Pick<FlowLayoutExecutionContext, 'placeLayout'> => ({
  placeLayout: input => {
    const findWidth = (elements: ReadonlyArray<InputFlowLayoutElement>): number | undefined => {
      for (const element of elements) {
        if (element.kind === 'leaf') continue;
        if (element.id === input.layout.id) return element.allocatedWidth;

        const width = findWidth(element.elements);
        if (width !== undefined) return width;
      }

      return undefined;
    };

    const allocatedWidth = findWidth(flow.elements);

    try {
      if (input.layout.kind === 'grid') {
        const layout = input.layout;
        const cellsById = gridCellsById(layout.placements);
        const grid = createGridLayout({
          columns: Array.from({ length: gridTrackCount(layout.placements, cellsById, 'column') }, () => ({
            kind: 'content' as const,
            mode: 'natural' as const,
          })),
          rows: Array.from({ length: gridTrackCount(layout.placements, cellsById, 'row') }, () => ({
            kind: 'content' as const,
            mode: 'natural' as const,
          })),
          rowGap: layout.gap.row,
          columnGap: layout.gap.column,
          justifyItems: LayoutAlignment.Center,
          alignItems: LayoutAlignment.Center,
          children: input.elements.map(element => {
            const cell = cellsById.get(element.id)!;
            const horizontal = Math.max(element.margin.left, element.margin.right);
            const vertical = Math.max(element.margin.top, element.margin.bottom);

            return {
              kind: LayoutItemKind.Grid,
              key: element.id,
              row: { start: cell.row, span: 1 },
              column: { start: cell.column, span: 1 },
              margin: { left: horizontal, right: horizontal, top: vertical, bottom: vertical },
              child: createGroupBodyAllocation({ x: 0, y: 0, width: element.size.width, height: element.size.height }),
            };
          }),
        });

        const children = grid.children?.map(item => context.bindChild(item.child, [])) ?? [];
        const compileContext: CompositeCompileContext = {
          ...context,
          proposal: intrinsicLayoutProposal('natural'),
          selectSourceChild: path => children[path[1] as number],
        };

        // 所有 relation 基于同一输入取最大标签尺寸，避免遍历顺序影响结果
        let rowGap = layout.gap.row;
        let columnGap = layout.gap.column;
        const ownerById = new Map<string, string>();

        const visit = (elements: ReadonlyArray<InputFlowLayoutElement>, owner?: string): void => {
          for (const element of elements) {
            const directOwner = cellsById.has(element.id) ? element.id : owner;
            if (directOwner !== undefined) ownerById.set(element.id, directOwner);
            if (element.kind !== 'leaf') visit(element.elements, directOwner);
          }
        };

        visit(flow.elements);

        for (const relation of flow.relations) {
          if (!layout.reserveLabelSpace || relation.labelSize === undefined) continue;

          const sourceId = ownerById.get(relation.source.id);
          const targetId = ownerById.get(relation.target.id);
          if (sourceId === undefined || targetId === undefined || sourceId === targetId) continue;

          const sourceCell = cellsById.get(sourceId)!;
          const targetCell = cellsById.get(targetId)!;
          const columns = Math.abs(sourceCell.column - targetCell.column);
          const rows = Math.abs(sourceCell.row - targetCell.row);
          if (columns > 0) {
            columnGap = Math.max(columnGap, layout.gap.column + relation.labelSize.width);
          }

          if (rows > 0) {
            rowGap = Math.max(rowGap, layout.gap.row + relation.labelSize.height);
          }
        }

        const artifact = compileGridLayout(
          { ...grid, rowGap, columnGap },
          { ...compileContext, evaluation: { kind: 'layout' } },
        ).artifact;
        if (artifact === undefined) return placementFailure(input, 'GridLayout returned no placement artifact.');

        return projectPlacementBounds(
          input,
          {
            bounds: artifact.container.allocationBounds,
            elements: artifact.items.map(item => ({ id: item.key, bounds: item.allocationBounds })),
          },
          flow,
        );
      }

      const flex = createFlexLayout({
        ...(allocatedWidth === undefined ? {} : { size: { x: { kind: 'fixed' as const, value: allocatedWidth } } }),
        direction: flexDirection(input.layout.direction),
        gap: input.layout.gap,
        alignItems: flexAlignment(input.layout.align),
        children: input.elements.map(element => ({
          kind: LayoutItemKind.Flex,
          key: element.id,
          child: createGroupBodyAllocation({ x: 0, y: 0, width: element.size.width, height: element.size.height }),
          margin: element.margin,
        })),
      });
      const children = flex.children?.map(item => context.bindChild(item.child, [])) ?? [];
      const artifact = compileFlexLayout(flex, {
        ...context,
        evaluation: { kind: 'layout' },
        proposal: intrinsicLayoutProposal('natural'),
        selectSourceChild: path => children[path[1] as number],
      }).artifact;
      if (artifact === undefined) return placementFailure(input, 'FlexLayout returned no placement artifact.');

      return projectPlacementBounds(
        input,
        {
          bounds: artifact.container.allocationBounds,
          elements: artifact.items.map(item => ({ id: item.key, bounds: item.allocationBounds })),
        },
        flow,
      );
    } catch (cause) {
      if (cause instanceof RetikzDiagramError) throw cause;
      return placementFailure(input, 'Layout composition failed.', cause);
    }
  },
});
