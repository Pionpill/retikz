import type { AxisAlignedBounds, BoundsRect } from '@retikz/math';
import { boundsOf, boundsToRect, expandBounds, mergeBoundsRects } from '@retikz/math';

import type { Transform } from '../../contract';
import type { CanonicalDropShadow } from '../../contract';
import type { IRPosition } from '../../schemas';
import { applyTransformChain } from '../_shared';

/**
 * 将边界矩形四个字段中的 `-0` 规范化为 `0`
 * @param bounds 待规范化的边界矩形
 * @returns 无负零的新边界矩形
 */
export const canonicalizeBoundsRect = (bounds: BoundsRect): BoundsRect => ({
  x: Object.is(bounds.x, -0) ? 0 : bounds.x,
  y: Object.is(bounds.y, -0) ? 0 : bounds.y,
  width: Object.is(bounds.width, -0) ? 0 : bounds.width,
  height: Object.is(bounds.height, -0) ? 0 : bounds.height,
});

/** 计算阴影外溢后的轴对齐边界 */
export const expandBoundsForShadow = (
  bounds: AxisAlignedBounds,
  shadow: CanonicalDropShadow | undefined,
): AxisAlignedBounds => {
  if (shadow === undefined) return bounds;

  const dx = shadow.offsetX;
  const dy = shadow.offsetY;
  const blur = shadow.blur ?? 0;

  return expandBounds(bounds, {
    left: blur + Math.max(0, -dx),
    right: blur + Math.max(0, dx),
    top: blur + Math.max(0, -dy),
    bottom: blur + Math.max(0, dy),
  });
};

/**
 * 将几何边界点及其阴影外溢范围合并到当前自动布局边界中
 * @param current 当前已累计的边界；无历史边界时传 `undefined`
 * @param boundsPoints 新增图元的边界贡献点
 * @param canon 可选的已解析阴影配置
 * @returns 合并后的轴对齐边界；无有效贡献点时原样返回 `current`
 */
export const mergeLayoutBounds = (
  current: AxisAlignedBounds | undefined,
  boundsPoints: ReadonlyArray<IRPosition>,
  canon?: CanonicalDropShadow,
): AxisAlignedBounds | undefined => {
  const bounds = boundsOf(boundsPoints);
  if (bounds === undefined) return current;

  // ⚡只修改本次计算创建的边界，省去每项合并的额外副本及 rest 参数数组
  const expanded = expandBoundsForShadow(bounds, canon);
  if (current !== undefined) {
    expanded.minX = Math.min(current.minX, expanded.minX);
    expanded.minY = Math.min(current.minY, expanded.minY);
    expanded.maxX = Math.max(current.maxX, expanded.maxX);
    expanded.maxY = Math.max(current.maxY, expanded.maxY);
  }
  return expanded;
};

/** 将分配矩形转换为四角贡献点 */
export const allocationPointsOf = (bounds: BoundsRect): Array<IRPosition> => {
  return [
    [bounds.x, bounds.y],
    [bounds.x + bounds.width, bounds.y],
    [bounds.x, bounds.y + bounds.height],
    [bounds.x + bounds.width, bounds.y + bounds.height],
  ];
};

/** 合并两个可选矩形，保留空贡献语义 */
export const unionBoundsRects = (
  left: BoundsRect | undefined,
  right: BoundsRect | undefined,
): BoundsRect | undefined => {
  if (left === undefined) return right;
  if (right === undefined) return left;

  return mergeBoundsRects(left, right);
};

/** 求矩形交集，无交集时返回 undefined */
export const intersectBoundsRects = (left: BoundsRect, right: BoundsRect): BoundsRect | undefined => {
  const x = Math.max(left.x, right.x);
  const y = Math.max(left.y, right.y);
  const maxX = Math.min(left.x + left.width, right.x + right.width);
  const maxY = Math.min(left.y + left.height, right.y + right.height);

  return maxX < x || maxY < y ? undefined : { x, y, width: maxX - x, height: maxY - y };
};

/** 从贡献点计算轴对齐矩形，无点时不贡献边界 */
const calculatePointBounds = (points: ReadonlyArray<IRPosition>): BoundsRect | undefined => {
  const bounds = boundsOf(points);
  return bounds === undefined ? undefined : boundsToRect(bounds);
};

/** 投影矩形四角并重新计算轴对齐边界 */
export const projectBoundsRect = (rect: BoundsRect, transforms: ReadonlyArray<Transform>): BoundsRect | undefined =>
  calculatePointBounds([
    applyTransformChain([rect.x, rect.y], transforms),
    applyTransformChain([rect.x + rect.width, rect.y], transforms),
    applyTransformChain([rect.x + rect.width, rect.y + rect.height], transforms),
    applyTransformChain([rect.x, rect.y + rect.height], transforms),
  ]);
