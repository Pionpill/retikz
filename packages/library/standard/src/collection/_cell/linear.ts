import type { CompositeCompileScopeProps, CompositeCompileContext, resolveBoxSpacing } from '@retikz/core';

import { measureCell } from './pipeline';
import type { CellPlacement } from './pipeline';
import type { CanonicalCell } from './resolve';

/** 线性排列一组单元格所需的物理布局参数 */
type LinearCellLayoutOptions = {
  /** 单元格按输入顺序递增的主轴排列方向 */
  direction: 'up' | 'down' | 'left' | 'right';
  /** 相邻单元格之间的间距 */
  gap: number;
  /** 单元格整体包围盒四周的外侧留白 */
  padding: ReturnType<typeof resolveBoxSpacing>;
  /** 写入每个单元格放置结果的角色类别 */
  role: CellPlacement['role'];
};

/**
 * 测量一组规范化单元格并沿指定主轴方向依次线性排列
 * @description 主轴方向保留各单元格自身测量尺寸并按 `gap` 隔开，其中 `'up'` 与 `'left'` 方向会从末端反向排列。
 * 交叉轴方向上未指定固定数值尺寸的单元格会自动拉伸以对齐最大交叉轴尺寸，指定了固定数值尺寸的单元格则在交叉轴上居中放置
 * @param items 待排列的规范化单元格列表
 * @param options 排列方向、间距、外侧留白与单元格角色等布局参数
 * @param scope 供单元格内容测量继承的父级作用域配置
 * @param context 复合组件编译上下文
 * @returns 所有单元格的局部放置结果以及包含外侧留白的总宽高
 */
export const layoutLinearCells = (
  items: Array<CanonicalCell>,
  options: LinearCellLayoutOptions,
  scope: CompositeCompileScopeProps,
  context: CompositeCompileContext,
) => {
  const { direction, gap, padding, role } = options;
  const horizontal = direction === 'left' || direction === 'right';
  const reverse = direction === 'up' || direction === 'left';
  let mainSize = 0;
  let crossSize = 0;
  const measured = items.map(cell => {
    const result = measureCell(cell, context, scope);
    mainSize += horizontal ? result.width : result.height;
    crossSize = Math.max(crossSize, horizontal ? result.height : result.width);
    return result;
  });
  mainSize += Math.max(0, items.length - 1) * gap;
  const width = (horizontal ? mainSize : crossSize) + padding.left + padding.right;
  const height = (horizontal ? crossSize : mainSize) + padding.top + padding.bottom;
  let cursor = 0;
  const cells: Array<CellPlacement> = measured.map(value => {
    const cellWidth = horizontal || typeof value.cell.layout.width === 'number' ? value.width : crossSize;
    const cellHeight = !horizontal || typeof value.cell.layout.height === 'number' ? value.height : crossSize;
    const size = horizontal ? cellWidth : cellHeight;
    const main = reverse ? mainSize - cursor - size : cursor;
    cursor += size + gap;
    return {
      measured: value,
      x: padding.left + (horizontal ? main : (crossSize - cellWidth) / 2),
      y: padding.top + (horizontal ? (crossSize - cellHeight) / 2 : main),
      width: cellWidth,
      height: cellHeight,
      role,
    };
  });
  return { cells, width, height };
};
