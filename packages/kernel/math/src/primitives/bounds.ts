import type { Position } from './point';

/** 轴对齐外接范围 */
export type AxisAlignedBounds = {
  /** 最小 x 坐标 */
  minX: number;
  /** 最小 y 坐标 */
  minY: number;
  /** 最大 x 坐标 */
  maxX: number;
  /** 最大 y 坐标 */
  maxY: number;
};

/** 左上角 + 尺寸表示的轴对齐外接矩形 */
export type BoundsRect = {
  /** 左上角 x 坐标 */
  x: number;
  /** 左上角 y 坐标 */
  y: number;
  /** 矩形宽度 */
  width: number;
  /** 矩形高度 */
  height: number;
};

/** 轴对齐外接范围半轴 */
export type BoundsHalfAxes = {
  /** x 方向半宽 */
  halfWidth: number;
  /** y 方向半高 */
  halfHeight: number;
};

/** 轴对齐外接范围外扩量 */
export type BoundsInsets = {
  /** 向左外扩距离 */
  left: number;
  /** 向右外扩距离 */
  right: number;
  /** 向上外扩距离 */
  top: number;
  /** 向下外扩距离 */
  bottom: number;
};

/**
 * 点集的轴对齐外接范围
 * @description 输入为空时返回 undefined；调用方按自身语义决定兜底、报错或忽略
 * @param points 待计算的二维点集
 * @returns 点集外接范围；空集返回 undefined
 */
export const boundsOf = (points: ReadonlyArray<Position>): AxisAlignedBounds | undefined => {
  if (points.length === 0) return undefined;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const [x, y] of points) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }

  return { maxX, maxY, minX, minY };
};

/**
 * 合并任意数量的轴对齐外接范围
 * @param bounds 待合并的范围，忽略 undefined
 * @returns 新建的合并范围；没有有效范围时返回 undefined
 */
export const mergeBounds = (...bounds: Array<AxisAlignedBounds | undefined>): AxisAlignedBounds | undefined => {
  let merged: AxisAlignedBounds | undefined;
  for (const current of bounds) {
    if (current === undefined) continue;
    if (merged === undefined) {
      merged = { ...current };
    } else {
      merged.minX = Math.min(merged.minX, current.minX);
      merged.minY = Math.min(merged.minY, current.minY);
      merged.maxX = Math.max(merged.maxX, current.maxX);
      merged.maxY = Math.max(merged.maxY, current.maxY);
    }
  }
  return merged;
};

/**
 * 将 min/max bounds 转成左上角 + 尺寸矩形
 * @param bounds 轴对齐的最小与最大坐标
 */
export const boundsToRect = ({ maxX, maxY, minX, minY }: AxisAlignedBounds): BoundsRect => ({
  x: minX,
  y: minY,
  width: maxX - minX,
  height: maxY - minY,
});

/**
 * 将左上角 + 尺寸矩形转成 min/max bounds
 * @param rect 矩形位置及宽高
 */
export const rectToBounds = ({ height, width, x, y }: BoundsRect): AxisAlignedBounds => ({
  minX: x,
  minY: y,
  maxX: x + width,
  maxY: y + height,
});

/**
 * 判断 bounds rect 四个字段是否都是 finite number
 * @param rect 矩形位置及宽高
 */
export const isFiniteBoundsRect = ({ height, width, x, y }: BoundsRect): boolean =>
  Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(width) && Number.isFinite(height);

/**
 * 判断 bounds rect 是否 finite 且宽高严格大于 0
 * @param rect 矩形位置及宽高
 */
export const isPositiveBoundsRect = (rect: BoundsRect): boolean =>
  isFiniteBoundsRect(rect) && rect.width > 0 && rect.height > 0;

/**
 * 轴对齐外接范围中心
 * @param bounds 轴对齐的最小与最大坐标
 */
export const centerOfBounds = ({ maxX, maxY, minX, minY }: AxisAlignedBounds): Position => [
  (minX + maxX) / 2,
  (minY + maxY) / 2,
];

/**
 * 轴对齐外接范围半轴
 * @param bounds 轴对齐的最小与最大坐标
 */
export const halfAxesOfBounds = ({ maxX, maxY, minX, minY }: AxisAlignedBounds): BoundsHalfAxes => ({
  halfWidth: (maxX - minX) / 2,
  halfHeight: (maxY - minY) / 2,
});

/**
 * 按四边外扩轴对齐外接范围
 * @param bounds 轴对齐的最小与最大坐标
 * @param insets 各边外扩距离；负值表示内缩
 */
export const expandBounds = (
  { maxX, maxY, minX, minY }: AxisAlignedBounds,
  { bottom, left, right, top }: BoundsInsets,
): AxisAlignedBounds => ({
  minX: minX - left,
  minY: minY - top,
  maxX: maxX + right,
  maxY: maxY + bottom,
});

/**
 * 轴对齐外接范围的四个角点
 * @param bounds 轴对齐的最小与最大坐标
 * @returns 依次返回左上、右上、左下、右下角点
 */
export const cornersOfBounds = ({ maxX, maxY, minX, minY }: AxisAlignedBounds): Array<Position> => [
  [minX, minY],
  [maxX, minY],
  [minX, maxY],
  [maxX, maxY],
];

/** 合并两个非空矩形，返回覆盖两者的最小轴对齐矩形 */
export const mergeBoundsRects = (left: BoundsRect, right: BoundsRect): BoundsRect => {
  const x = Math.min(left.x, right.x);
  const y = Math.min(left.y, right.y);
  const width = Math.max(left.x + left.width, right.x + right.width) - x;
  const height = Math.max(left.y + left.height, right.y + right.height) - y;
  return { x, y, width, height };
};
