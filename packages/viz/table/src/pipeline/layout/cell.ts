import type { BoundsInsets, BoundsRect } from '@retikz/math';

import { RetikzTableError } from '../../error';
import { deepFreeze } from '../../shared';
import type { CompiledTableTrackLayout } from './types';

/** 单元格几何计算支持的轴向对齐方式 */
export type TableCellAlignment = 'start' | 'center' | 'end';

/** 由内容分配边界与内边距合成的单元格外部尺寸 */
type TableCellOuterSize = Readonly<{
  /** 有限非负横向外部尺寸 */
  width: number;
  /** 有限非负纵向外部尺寸 */
  height: number;
}>;

/** 重放根节点外层使用的表格局部平移量 */
export type TableCellTranslation = Readonly<{
  /** 有限横向平移量 */
  x: number;
  /** 有限纵向平移量 */
  y: number;
}>;

/** 根据规范轨道计算跨行列单元格外框的输入 */
type InputTableCellBox = Readonly<{
  /** 规范化后的行轨道几何 */
  rows: ReadonlyArray<CompiledTableTrackLayout>;
  /** 规范化后的列轨道几何 */
  columns: ReadonlyArray<CompiledTableTrackLayout>;
  /** 起始规范行下标 */
  rowIndex: number;
  /** 起始规范列下标 */
  columnIndex: number;
  /** 连续覆盖的行数 */
  rowSpan: number;
  /** 连续覆盖的列数 */
  columnSpan: number;
  /** 相邻行间的有限非负间距 */
  rowGap: number;
  /** 相邻列间的有限非负间距 */
  columnGap: number;
}>;

/** 单元格内容区与内容分配边界对齐的计算输入 */
type InputTableCellTranslation = Readonly<{
  /** 扣除内边距后的表格局部内容区 */
  contentBox: BoundsRect;
  /** 重放根节点局部坐标系下的 Core 分配边界 */
  allocationBounds: BoundsRect;
  /** 横向对齐方式 */
  horizontalAlign: TableCellAlignment;
  /** 纵向对齐方式 */
  verticalAlign: TableCellAlignment;
}>;

const assertFiniteNonnegative = (value: number, name: string): void => {
  if (!Number.isFinite(value) || value < 0) {
    throw new RetikzTableError(`table: ${name} must be a finite nonnegative number`);
  }
};

const assertBoundsRect = (rect: BoundsRect, name: string): void => {
  if (!Number.isFinite(rect.x) || !Number.isFinite(rect.y)) {
    throw new RetikzTableError(`table: ${name} must have finite x and y`);
  }

  assertFiniteNonnegative(rect.width, `${name} width`);
  assertFiniteNonnegative(rect.height, `${name} height`);
};

const assertPadding = (padding: Readonly<BoundsInsets>): void => {
  assertFiniteNonnegative(padding.top, 'padding top');
  assertFiniteNonnegative(padding.right, 'padding right');
  assertFiniteNonnegative(padding.bottom, 'padding bottom');
  assertFiniteNonnegative(padding.left, 'padding left');
};

const assertStartAndSpan = (start: number, span: number, count: number, axis: string): void => {
  if (!Number.isInteger(start) || start < 0) {
    throw new RetikzTableError(`table: ${axis}Index must be a nonnegative integer`);
  }

  if (!Number.isInteger(span) || span <= 0) {
    throw new RetikzTableError(`table: ${axis}Span must be a positive integer`);
  }

  if (start + span > count) {
    throw new RetikzTableError(`table: ${axis} span range exceeds ${count} tracks`);
  }
};

/** 按轴向对齐方式计算区间上的起点、中点或终点锚点 */
const alignmentAnchor = (start: number, size: number, alignment: TableCellAlignment): number => {
  switch (alignment) {
    case 'start':
      return start;
    case 'center':
      return start + size / 2;
    case 'end':
      return start + size;
    default:
      return alignment satisfies never;
  }
};

/**
 * 根据内容分配边界与单元格内边距计算单元格外部尺寸贡献
 *
 * @param allocationBounds 单元格内容的分配边界
 * @param padding 单元格四边内边距
 * @returns 已冻结的外部宽与高
 * @throws {RetikzTableError} 当边界、内边距或结果尺寸非有限非负值时抛出
 */
export const computeTableCellOuterSize = (
  allocationBounds: BoundsRect,
  padding: Readonly<BoundsInsets>,
): TableCellOuterSize => {
  assertBoundsRect(allocationBounds, 'allocationBounds');
  assertPadding(padding);
  const width = allocationBounds.width + padding.left + padding.right;
  const height = allocationBounds.height + padding.top + padding.bottom;
  if (!Number.isFinite(width) || !Number.isFinite(height)) {
    throw new RetikzTableError('table: Cell outer size must be finite');
  }

  return deepFreeze({ width, height });
};

/**
 * 根据已求解的行列轨道与间距计算跨行列单元格的表格局部外框
 *
 * @param input 行列轨道几何、单元格起始下标、跨度与行列间距
 * @returns 已冻结的单元格外框边界（包含跨越的内部轨道间距）
 * @throws {RetikzTableError} 当轨道顺序、跨度或间距非法时抛出
 */
export const computeTableCellBox = (input: InputTableCellBox): BoundsRect => {
  const assertTrackLayouts = (tracks: ReadonlyArray<CompiledTableTrackLayout>, axis: string): void => {
    tracks.forEach((track, index) => {
      if (track.index !== index) {
        throw new RetikzTableError(`table: ${axis} track ${index} has non-canonical index ${track.index}`);
      }

      if (!Number.isFinite(track.offset)) {
        throw new RetikzTableError(`table: ${axis} track ${index} offset must be finite`);
      }

      assertFiniteNonnegative(track.size, `${axis} track ${index} size`);
    });
  };

  assertTrackLayouts(input.rows, 'row');
  assertTrackLayouts(input.columns, 'column');
  assertStartAndSpan(input.rowIndex, input.rowSpan, input.rows.length, 'row');
  assertStartAndSpan(input.columnIndex, input.columnSpan, input.columns.length, 'column');
  assertFiniteNonnegative(input.rowGap, 'rowGap');
  assertFiniteNonnegative(input.columnGap, 'columnGap');

  const row = input.rows[input.rowIndex];
  const column = input.columns[input.columnIndex];
  const width =
    input.columns
      .slice(input.columnIndex, input.columnIndex + input.columnSpan)
      .reduce((total, track) => total + track.size, 0) +
    (input.columnSpan - 1) * input.columnGap;
  const height =
    input.rows.slice(input.rowIndex, input.rowIndex + input.rowSpan).reduce((total, track) => total + track.size, 0) +
    (input.rowSpan - 1) * input.rowGap;
  const box = { x: column.offset, y: row.offset, width, height };
  assertBoundsRect(box, 'Cell box');

  return deepFreeze(box);
};

/**
 * 按四边内边距向内收缩单元格外框，计算内容区边界
 *
 * @param box 单元格在表格局部坐标下的外框
 * @param padding 单元格四边内边距
 * @returns 已冻结的内容区边界，宽高下限夹紧为 0
 * @throws {RetikzTableError} 当外框或内边距非法时抛出
 */
export const computeTableCellContentBox = (box: BoundsRect, padding: Readonly<BoundsInsets>): BoundsRect => {
  assertBoundsRect(box, 'Cell box');
  assertPadding(padding);
  const contentBox = {
    x: box.x + Math.min(padding.left, box.width),
    y: box.y + Math.min(padding.top, box.height),
    width: Math.max(0, box.width - padding.left - padding.right),
    height: Math.max(0, box.height - padding.top - padding.bottom),
  };
  assertBoundsRect(contentBox, 'Cell contentBox');

  return deepFreeze(contentBox);
};

/**
 * 根据内容区与缩放后分配边界的对齐锚点计算表格局部平移量
 *
 * @param input 内容区边界、分配边界及横纵对齐方式
 * @returns 已冻结的表格局部平移量
 * @throws {RetikzTableError} 当输入边界或结果平移量非有限值时抛出
 */
export const calculateTableCellTranslation = (input: InputTableCellTranslation): TableCellTranslation => {
  assertBoundsRect(input.contentBox, 'contentBox');
  assertBoundsRect(input.allocationBounds, 'allocationBounds');
  const x =
    alignmentAnchor(input.contentBox.x, input.contentBox.width, input.horizontalAlign) -
    alignmentAnchor(input.allocationBounds.x, input.allocationBounds.width, input.horizontalAlign);
  const y =
    alignmentAnchor(input.contentBox.y, input.contentBox.height, input.verticalAlign) -
    alignmentAnchor(input.allocationBounds.y, input.allocationBounds.height, input.verticalAlign);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new RetikzTableError('table: Cell translation must contain finite x and y');
  }

  return deepFreeze({ x, y });
};
