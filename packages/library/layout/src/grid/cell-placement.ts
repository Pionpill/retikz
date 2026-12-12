import type { KeyedLayoutItem } from '../_layout';
import { RetikzLayoutError, RetikzLayoutErrorCode } from '../errors';
import type { MeasuredGridItem } from './layout-state';
import type { CanonicalGridLayoutItem } from './resolve';
import { GRID_LAYOUT_MAX_TRACKS_PER_AXIS, GridAutoFlow, GridOverlap } from './schema';

/** 网格单元格放置求解器所需的子项位置摘要 */
type GridPlacementItem = Pick<KeyedLayoutItem<CanonicalGridLayoutItem>, 'key' | 'column' | 'row'> &
  Pick<MeasuredGridItem, 'sourceIndex'>;

/** 单个网格子项经放置求解后得到的零基行列区域 */
type CompiledGridPlacement = Pick<KeyedLayoutItem<CanonicalGridLayoutItem>, 'key'> & Omit<MeasuredGridItem, 'authored'>;

/** 网格单元格放置求解器的输出结果，包含最终网格维度与逐项位置 */
type GridPlacementResult = {
  /** 包含自动扩展隐式列在内的最终列数 */
  columnCount: number;
  /** 包含自动扩展隐式行在内的最终行数 */
  rowCount: number;
  /** 按作者顺序排列的子项行列放置结果 */
  items: Array<CompiledGridPlacement>;
};

/** 已被子项占用的零基半开网格区域 */
type OccupiedRect = {
  /** 起始列索引（含） */
  columnStart: number;
  /** 结束列索引（不含） */
  columnEnd: number;
  /** 起始行索引（含） */
  rowStart: number;
  /** 结束行索引（不含） */
  rowEnd: number;
};

/**
 * 计算单轴放置区域的结束轨道索引，并在相加前校验不超出单轴轨道上限
 * @param start 零基起始轨道索引
 * @param span 正整数轨道跨度
 * @param axis 当前校验的轨道轴方向
 * @param key 子项标识，用于构造错误信息
 * @returns 结束轨道索引（不含）
 * @throws 当起始索引与跨度之和超出 `GRID_LAYOUT_MAX_TRACKS_PER_AXIS` 时抛出 `RetikzLayoutError`（错误码 `PlacementInvalid`）
 */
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

/**
 * 按已登记顺序查找与候选区域相交的第一个已占用区域
 * @param candidate 待检测的候选网格区域
 * @param occupied 已登记的占用区域列表
 * @returns 首个发生重叠的已占用区域；无冲突时返回 `undefined`
 */
const firstOverlap = (candidate: OccupiedRect, occupied: ReadonlyArray<OccupiedRect>): OccupiedRect | undefined =>
  occupied.find(
    rect =>
      candidate.columnStart < rect.columnEnd &&
      rect.columnStart < candidate.columnEnd &&
      candidate.rowStart < rect.rowEnd &&
      rect.rowStart < candidate.rowEnd,
  );

/**
 * 求解网格子项的最终行列位置与跨度
 * @description 求解分三个阶段顺序执行：先登记行列起点均已显式指定的子项，再放置仅指定单轴起点的子项，最后按非紧凑游标沿自动流向放置完全自动定位的子项，并在需要时扩展隐式轨道数量
 * @param items 按作者顺序排列的待放置网格子项摘要
 * @param options 显式轨道数量、自动放置流向与显式重叠策略配置
 * @param options.explicitColumns 容器显式声明的列轨道数量
 * @param options.explicitRows 容器显式声明的行轨道数量，初始行维度至少保留 1 行
 * @param options.autoFlow 完全自动定位子项的填充方向
 * @param options.overlap 行列均显式定位的子项发生区域重叠时的处理策略
 * @returns 包含最终列数、行数以及按作者顺序排列的子项放置结果
 * @throws 当显式定位子项在禁止重叠策略下发生冲突，或任意子项的轨道范围超出 `GRID_LAYOUT_MAX_TRACKS_PER_AXIS` 时抛出 `RetikzLayoutError`（错误码 `PlacementInvalid`）
 */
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
