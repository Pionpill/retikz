import type { BoundsRect } from '@retikz/math';

import { deepFreeze } from '../../shared';
import type { TableCellAlignment, TableCellTranslation } from './cell';
import { calculateTableCellTranslation } from './cell';
import type { TableCellFit, TableCellFitScale } from './fit';
import { calculateTableCellFitScale, projectTableCellBounds } from './fit';

/** 单元格内容溢出计算支持的策略 */
export type TableCellOverflow = 'visible' | 'clip';

/** 单元格内容缩放、对齐与溢出放置的几何输入 */
type InputTableCellContentPlacement = Readonly<{
  /** 重放根节点局部坐标系下缩放前的分配边界 */
  sourceAllocationBounds: BoundsRect;
  /** 重放根节点局部坐标系下缩放前的视觉边界 */
  sourceVisualOverflowBounds: BoundsRect;
  /** 表格局部坐标系中的内容区 */
  contentBox: BoundsRect;
  /** 横向对齐方式 */
  horizontalAlign: TableCellAlignment;
  /** 纵向对齐方式 */
  verticalAlign: TableCellAlignment;
  /** 内容缩放适配策略 */
  fit: TableCellFit;
  /** 内容溢出策略 */
  overflow: TableCellOverflow;
}>;

/** 单元格内容最终放置的纯数值几何结果 */
type TableCellContentPlacement = Readonly<{
  /** 相对重放根节点的轴向缩放比例 */
  scale: TableCellFitScale;
  /** 缩放后施加的表格局部平移量 */
  translation: TableCellTranslation;
  /** 变换后在表格局部坐标系中的分配边界 */
  contentAllocationBounds: BoundsRect;
  /** 应用溢出策略后在表格局部坐标系中的可见边界 */
  visualOverflowBounds: BoundsRect;
  /** 内容区宽高均为正且启用裁剪时的表格局部裁剪矩形 */
  clipBounds?: BoundsRect;
  /** 最终下沉时是否需要重放内容子节点 */
  replayContent: boolean;
}>;

/**
 * 计算单元格内容在缩放、对齐与溢出策略作用下的最终放置几何
 *
 * @param input 内容原始边界、内容区边界、对齐方式、缩放策略与溢出策略
 * @returns 已冻结的缩放、平移、分配边界、可见边界与裁剪结果
 */
export const placeTableCellContent = (input: InputTableCellContentPlacement): TableCellContentPlacement => {
  const scale = calculateTableCellFitScale(input.sourceAllocationBounds, input.contentBox, input.fit);
  const scaledAllocationBounds = projectTableCellBounds(input.sourceAllocationBounds, scale, { x: 0, y: 0 });
  const translation = calculateTableCellTranslation({
    contentBox: input.contentBox,
    allocationBounds: scaledAllocationBounds,
    horizontalAlign: input.horizontalAlign,
    verticalAlign: input.verticalAlign,
  });
  const contentAllocationBounds = projectTableCellBounds(input.sourceAllocationBounds, scale, translation);
  const transformedVisualBounds = projectTableCellBounds(input.sourceVisualOverflowBounds, scale, translation);

  if (input.overflow === 'visible') {
    return deepFreeze({
      scale,
      translation,
      contentAllocationBounds,
      visualOverflowBounds: transformedVisualBounds,
      replayContent: true,
    });
  }

  if (input.contentBox.width === 0 || input.contentBox.height === 0) {
    return deepFreeze({
      scale,
      translation,
      contentAllocationBounds,
      visualOverflowBounds: { ...input.contentBox },
      replayContent: false,
    });
  }

  const contentRight = input.contentBox.x + input.contentBox.width;
  const contentBottom = input.contentBox.y + input.contentBox.height;
  const x = Math.min(Math.max(transformedVisualBounds.x, input.contentBox.x), contentRight);
  const y = Math.min(Math.max(transformedVisualBounds.y, input.contentBox.y), contentBottom);
  const right = Math.min(transformedVisualBounds.x + transformedVisualBounds.width, contentRight);
  const bottom = Math.min(transformedVisualBounds.y + transformedVisualBounds.height, contentBottom);
  const visualOverflowBounds = {
    x,
    y,
    width: Math.max(0, right - x),
    height: Math.max(0, bottom - y),
  };

  return deepFreeze({
    scale,
    translation,
    contentAllocationBounds,
    visualOverflowBounds,
    clipBounds: { ...input.contentBox },
    replayContent: true,
  });
};
