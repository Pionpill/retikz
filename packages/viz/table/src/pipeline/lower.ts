import type { IRNode, IRPaintValue, IRPath, IRScope } from '@retikz/core';
import type { BoundsRect } from '@retikz/math';

import type { TableBorderPathMeta } from '../contract';
import type { IRTableCellBackground } from '../schemas';
import type { DeepReadonly } from '../shared';
import type { CompiledTableLayout, TableBorderEdge } from './layout';

/** 构造边框 Core Path 附带的稳定 JSON 溯源元数据 */
const tableBorderPathMetaOf = (edge: TableBorderEdge, tableId?: string): TableBorderPathMeta => ({
  kind: 'tableBorder',
  ...(tableId === undefined ? {} : { tableId }),
  edgeKey: edge.key,
  atomicKeys: edge.atoms.map(atom => atom.key),
});

/**
 * 生成用于占位表格分配边界的透明 Core 哨兵节点，使表格尺寸参与场景边界计算
 *
 * @param bounds 表格局部坐标下的分配边界
 * @returns 无可见描边与填充的矩形 Core 节点
 */
export const emitTableBoundsSentinel = (bounds: CompiledTableLayout['allocationBounds']): IRNode => ({
  type: 'node',
  position: [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2],
  shape: 'rectangle',
  meta: { role: 'tableBounds' },
  style: { fill: 'none', stroke: 'none', opacity: 0 },
  layout: { minimumSize: { width: bounds.width, height: bounds.height }, padding: 0 },
});

/**
 * 将可见单元格背景盒下沉为无描边的闭合 Core 路径
 *
 * @param background 单元格背景样式；为 `undefined`、无填充或完全透明时不生成路径
 * @param box 单元格在表格局部坐标系下的外边界；宽或高为 0 时不生成路径
 * @param masterColor 解析 `currentColor` 时使用的主颜色
 * @returns 闭合矩形 Core 路径；背景不可见时返回 `undefined`
 */
export const emitTableCellBackground = (
  background: DeepReadonly<IRTableCellBackground> | undefined,
  box: BoundsRect,
  masterColor: string,
): IRPath | undefined => {
  if (
    background === undefined ||
    background.fill === 'none' ||
    (background.fillOpacity ?? 1) === 0 ||
    box.width === 0 ||
    box.height === 0
  ) {
    return undefined;
  }

  const right = box.x + box.width;
  const bottom = box.y + box.height;

  return {
    type: 'path',
    children: [
      { type: 'step', kind: 'move', to: [box.x, box.y] },
      { type: 'step', kind: 'line', to: [right, box.y] },
      { type: 'step', kind: 'line', to: [right, bottom] },
      { type: 'step', kind: 'line', to: [box.x, bottom] },
      { type: 'step', kind: 'cycle' },
    ],
    style: {
      color: masterColor,
      fill: structuredClone(background.fill) as IRPaintValue,
      stroke: 'none',
      opacity: { fill: background.fillOpacity ?? 1, stroke: 0 },
    },
  };
};

/**
 * 将已合并的可见边框线段下沉为 Core 路径
 *
 * @param edge 已解析并合并的可见边框线段
 * @param tableId 可选的所属表格标识，提供时会据此生成稳定的路径 `id`
 * @returns 携带完整描边样式与边框元数据的 Core 路径
 */
export const emitTableBorderPath = (edge: TableBorderEdge, tableId?: string): IRPath => ({
  type: 'path',
  ...(tableId === undefined ? {} : { id: `${tableId}/border/${edge.key}` }),
  meta: tableBorderPathMetaOf(edge, tableId),
  children: [
    { type: 'step', kind: 'move', to: [edge.start.x, edge.start.y] },
    { type: 'step', kind: 'line', to: [edge.end.x, edge.end.y] },
  ],
  style: {
    fill: 'none',
    color: edge.style.color,
    stroke: structuredClone(edge.style.stroke) as IRPaintValue,
    strokeWidth: edge.style.width,
    ...(edge.style.dashPattern === undefined ? {} : { dashPattern: [...edge.style.dashPattern] }),
    dashOffset: edge.style.dashOffset,
    lineCap: edge.style.lineCap,
    lineJoin: edge.style.lineJoin,
    opacity: { stroke: edge.style.strokeOpacity },
  },
});

/**
 * 将全部可见边框线段汇总为单个表格边框 Core Scope
 *
 * @param edges 按绘制顺序排列的可见边框线段列表
 * @param tableId 可选的所属表格标识
 * @returns 包含全部边框路径的 Core Scope
 */
export const emitTableBorderScope = (edges: ReadonlyArray<TableBorderEdge>, tableId?: string): IRScope => ({
  type: 'scope',
  meta: { role: 'tableBorders' },
  children: edges.map(edge => emitTableBorderPath(edge, tableId)),
});
