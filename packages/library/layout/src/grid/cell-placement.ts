import { RetikzLayoutError, RetikzLayoutErrorCode } from '../errors';
import type { KeyedLayoutItem } from '../shared';
import { GRID_LAYOUT_MAX_TRACKS_PER_AXIS, GridAutoFlow, GridOverlap } from './constants';
import type { MeasuredGridItem } from './layout-state';
import type { CanonicalGridLayoutItem } from './resolve';

/** Grid placement solver 接受的 canonical item 摘要 */
type GridPlacementItem = Pick<KeyedLayoutItem<CanonicalGridLayoutItem>, 'key' | 'column' | 'row'> &
  Pick<MeasuredGridItem, 'sourceIndex'>;

/** Grid item 求解后的零基 track 区域 */
type CompiledGridPlacement = Pick<KeyedLayoutItem<CanonicalGridLayoutItem>, 'key'> & Omit<MeasuredGridItem, 'authored'>;

/** Grid placement solver 的完整 extent 与 authored-order 结果 */
type GridPlacementResult = {
  /** 包含自动扩展轨道的最终列数 */
  columnCount: number;
  /** 包含自动扩展轨道的最终行数 */
  rowCount: number;
  /** 保持作者顺序的逐项放置结果 */
  items: Array<CompiledGridPlacement>;
};

type OccupiedRect = {
  columnStart: number;
  columnEnd: number;
  rowStart: number;
  rowEnd: number;
};

/** 在任何加法前校验单轴 start/span 不超过 track guard */
const guardedEnd = (start: number, span: number, axis: 'column' | 'row', key: string): number => {
  if (start > GRID_LAYOUT_MAX_TRACKS_PER_AXIS - span) {
    throw new RetikzLayoutError({
      code: RetikzLayoutErrorCode.PlacementInvalid,
      message: `GridLayout item '${key}' exceeds the ${axis} track guard`,
      details: { axis, key, span, start, trackGuard: GRID_LAYOUT_MAX_TRACKS_PER_AXIS },
    });
  }

  return start + span;
};

/** 按登记顺序查找首个占位冲突 */
const firstOverlap = (candidate: OccupiedRect, occupied: ReadonlyArray<OccupiedRect>): OccupiedRect | undefined =>
  occupied.find(
    rect =>
      candidate.columnStart < rect.columnEnd &&
      rect.columnStart < candidate.columnEnd &&
      candidate.rowStart < rect.rowEnd &&
      rect.rowStart < candidate.rowEnd,
  );

/** 求解 explicit、partial 与 non-dense auto placement */
export const solveGridPlacements = (
  items: ReadonlyArray<GridPlacementItem>,
  options: {
    explicitColumns: number;
    explicitRows: number;
    autoFlow: GridAutoFlow;
    overlap: GridOverlap;
  },
): GridPlacementResult => {
  let columnCount = options.explicitColumns;
  let rowCount = Math.max(options.explicitRows, 1);
  const occupied: Array<OccupiedRect> = [];
  const resolved: Array<CompiledGridPlacement> = Array.from({ length: items.length });

  const register = (placement: CompiledGridPlacement, allowOverlap = false): void => {
    const rect: OccupiedRect = {
      columnStart: placement.columnStart,
      columnEnd: placement.columnStart + placement.columnSpan,
      rowStart: placement.rowStart,
      rowEnd: placement.rowStart + placement.rowSpan,
    };
    if (!allowOverlap && firstOverlap(rect, occupied) !== undefined) {
      throw new RetikzLayoutError({
        code: RetikzLayoutErrorCode.PlacementInvalid,
        message: `GridLayout item '${placement.key}' overlaps an occupied explicit area`,
        details: { key: placement.key, phase: 'explicit-placement' },
      });
    }

    occupied.push(rect);
    resolved[placement.sourceIndex] = placement;
    columnCount = Math.max(columnCount, rect.columnEnd);
    rowCount = Math.max(rowCount, rect.rowEnd);
  };

  for (const item of items) {
    const columnStart = item.column.start;
    const rowStart = item.row.start;
    if (columnStart === undefined || rowStart === undefined) continue;

    const columnSpan = item.column.span;
    const rowSpan = item.row.span;
    guardedEnd(columnStart, columnSpan, 'column', item.key);
    guardedEnd(rowStart, rowSpan, 'row', item.key);
    register(
      {
        key: item.key,
        sourceIndex: item.sourceIndex,
        columnStart,
        columnSpan,
        rowStart,
        rowSpan,
      },
      options.overlap === GridOverlap.Allow,
    );
  }

  for (const item of items) {
    const { start: columnStart, span: columnSpan } = item.column;
    const { start: rowStart, span: rowSpan } = item.row;
    if ((columnStart !== undefined) === (rowStart !== undefined)) continue;
    if (rowStart !== undefined) {
      const rowEnd = guardedEnd(rowStart, rowSpan, 'row', item.key);
      rowCount = Math.max(rowCount, rowEnd);
      let resolvedColumnStart = 0;

      for (;;) {
        const columnEnd = guardedEnd(resolvedColumnStart, columnSpan, 'column', item.key);
        const collision = firstOverlap({ columnStart: resolvedColumnStart, columnEnd, rowStart, rowEnd }, occupied);
        if (collision === undefined) break;
        resolvedColumnStart = collision.columnEnd;
      }

      register({
        key: item.key,
        sourceIndex: item.sourceIndex,
        columnStart: resolvedColumnStart,
        columnSpan,
        rowStart,
        rowSpan,
      });
    } else if (columnStart !== undefined) {
      const columnEnd = guardedEnd(columnStart, columnSpan, 'column', item.key);
      columnCount = Math.max(columnCount, columnEnd);
      let resolvedRowStart = 0;

      for (;;) {
        const rowEnd = guardedEnd(resolvedRowStart, rowSpan, 'row', item.key);
        const collision = firstOverlap({ columnStart, columnEnd, rowStart: resolvedRowStart, rowEnd }, occupied);
        if (collision === undefined) break;
        resolvedRowStart = collision.rowEnd;
      }

      register({
        key: item.key,
        sourceIndex: item.sourceIndex,
        columnStart,
        columnSpan,
        rowStart: resolvedRowStart,
        rowSpan,
      });
    }
  }

  let cursorColumn = 0;
  let cursorRow = 0;

  for (const item of items) {
    if (item.column.start !== undefined || item.row.start !== undefined) continue;

    const columnSpan = item.column.span;
    const rowSpan = item.row.span;
    if (options.autoFlow === GridAutoFlow.Row) {
      guardedEnd(0, columnSpan, 'column', item.key);
      columnCount = Math.max(columnCount, columnSpan);
    } else {
      guardedEnd(0, rowSpan, 'row', item.key);
      rowCount = Math.max(rowCount, rowSpan);
    }

    for (;;) {
      if (options.autoFlow === GridAutoFlow.Row && cursorColumn > columnCount - columnSpan) {
        cursorColumn = 0;
        cursorRow += 1;
      }

      if (options.autoFlow === GridAutoFlow.Column && cursorRow > rowCount - rowSpan) {
        cursorRow = 0;
        cursorColumn += 1;
      }

      const columnEnd = guardedEnd(cursorColumn, columnSpan, 'column', item.key);
      const rowEnd = guardedEnd(cursorRow, rowSpan, 'row', item.key);
      const collision = firstOverlap({ columnStart: cursorColumn, columnEnd, rowStart: cursorRow, rowEnd }, occupied);
      if (collision === undefined) break;
      if (options.autoFlow === GridAutoFlow.Row) cursorColumn = collision.columnEnd;
      else cursorRow = collision.rowEnd;
    }

    const placement = {
      key: item.key,
      sourceIndex: item.sourceIndex,
      columnStart: cursorColumn,
      columnSpan,
      rowStart: cursorRow,
      rowSpan,
    };
    register(placement);
    if (options.autoFlow === GridAutoFlow.Row) cursorColumn += columnSpan;
    else cursorRow += rowSpan;
  }

  return {
    columnCount,
    rowCount,
    items: resolved,
  };
};
