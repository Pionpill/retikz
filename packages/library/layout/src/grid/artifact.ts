import { LayoutAlignmentGuideDimension } from '@retikz/core';

import type { LayoutAxisSpan, LayoutRect, LayoutSpacingArtifact } from '../_layout';
import { appendAxisSpacingSegments, createLayoutArtifactItem, sortLayoutSpacing } from '../_layout';
import type { MeasuredGridItem, PlacedGridItem } from './layout-state';
import type { CanonicalGridLayout } from './resolve';
import type { GridLayoutArtifact } from './schema';

/**
 * 根据最终定位结果生成网格布局的只读编译产物
 * @description 产物记录容器的分配边界与内容边界、按作者顺序排列的子项位置与行列跨度、已定位的列轨道与行轨道，以及按坐标排序的间距片段
 * @param params 组装网格布局产物所需的最终布局数据
 * @param params.placedBySource 按作者顺序排列的已定位网格子项
 * @param params.allocation 网格容器的完整分配区域
 * @param params.content 扣除容器内边距后的内容区域
 * @param params.node 已解析的网格容器配置，用于读取固定列间距与行间距
 * @param params.measured 与最终定位结果对应的网格子项记录，用于读取子项标识 `key`
 * @param params.positionedRows 已完成坐标定位的物理行轨道列表
 * @param params.positionedColumns 已完成坐标定位的物理列轨道列表
 * @returns 可供布局检查与辅助线生成的只读网格布局产物
 */
export const createGridLayoutArtifact = ({
  placedBySource,
  allocation,
  content,
  node,
  measured,
  positionedRows,
  positionedColumns,
}: {
  placedBySource: ReadonlyArray<PlacedGridItem>;
  allocation: LayoutRect;
  content: LayoutRect;
  node: CanonicalGridLayout;
  measured: ReadonlyArray<MeasuredGridItem>;
  positionedRows: ReadonlyArray<LayoutAxisSpan>;
  positionedColumns: ReadonlyArray<LayoutAxisSpan>;
}): GridLayoutArtifact => {
  const items = placedBySource.map((placed, sourceIndex) => ({
    ...createLayoutArtifactItem({
      key: measured[sourceIndex].authored.key,
      sourceIndex,
      margin: placed.margin,
      slotBounds: placed.slotBounds,
      result: placed.result,
      translation: placed.translation,
    }),
    column: placed.columnStart,
    row: placed.rowStart,
    columnSpan: placed.columnSpan,
    rowSpan: placed.rowSpan,
  }));

  const trackArtifacts = (positioned: ReadonlyArray<LayoutAxisSpan>) =>
    positioned.map(track => ({
      start: track.start,
      size: track.size,
    }));

  const spacing: Array<LayoutSpacingArtifact> = [];
  appendAxisSpacingSegments(spacing, {
    axis: LayoutAlignmentGuideDimension.X,
    segments: positionedColumns,
    containerStart: content.x,
    containerSize: content.width,
    crossStart: content.y,
    crossSize: content.height,
    gap: node.columnGap,
  });
  appendAxisSpacingSegments(spacing, {
    axis: LayoutAlignmentGuideDimension.Y,
    segments: positionedRows,
    containerStart: content.y,
    containerSize: content.height,
    crossStart: content.x,
    crossSize: content.width,
    gap: node.rowGap,
  });

  return {
    kind: 'grid',
    container: { allocationBounds: allocation, contentBounds: content },
    items,
    columns: trackArtifacts(positionedColumns),
    rows: trackArtifacts(positionedRows),
    spacing: sortLayoutSpacing(spacing),
  };
};
