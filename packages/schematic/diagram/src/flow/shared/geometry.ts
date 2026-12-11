import { curve, DEFAULT_EPSILON } from '@retikz/math';
import type { BoundsRect, CurveSegment } from '@retikz/math';

/** 曲线细分检测的空间分辨率（单位为用户单位） */
const CURVE_TOLERANCE = 0.25;

const MAX_DEPTH = 8;

/**
 * 计算曲线段的精确轴对齐包围盒
 *
 * @param segment 待求包络的曲线段
 * @returns 包含整条曲线段极值的包围矩形
 */
export const getFlowCurveBounds = (segment: CurveSegment): BoundsRect => {
  const x = curve.projectedRange(segment, [1, 0]);
  const y = curve.projectedRange(segment, [0, 1]);
  return { x: x.min, y: y.min, width: x.max - x.min, height: y.max - y.min };
};

/**
 * 判断两个矩形在包含相切与数值容差（`DEFAULT_EPSILON`）的前提下是否重叠
 *
 * @param a 第一个矩形
 * @param b 第二个矩形
 * @returns 两矩形相交或相切时返回 `true`
 */
export const doFlowBoundsOverlap = (a: Readonly<BoundsRect>, b: Readonly<BoundsRect>): boolean =>
  a.x <= b.x + b.width + DEFAULT_EPSILON &&
  b.x <= a.x + a.width + DEFAULT_EPSILON &&
  a.y <= b.y + b.height + DEFAULT_EPSILON &&
  b.y <= a.y + a.height + DEFAULT_EPSILON;

/**
 * 通过自适应二分细分查找曲线段与障碍矩形可能接触的连续参数区间
 *
 * @param segment 待检测的曲线段
 * @param obstacle 障碍物包围盒
 * @param exemptStart 为 `true` 时忽略触及参数起点 `0` 的接触区间，默认 `false`
 * @param exemptEnd 为 `true` 时忽略触及参数终点 `1` 的接触区间，默认 `false`
 * @returns 按参数递增排列的 `[start, end]` 接触区间列表
 */
export const findFlowCurveObstacleIntervals = (
  segment: CurveSegment,
  obstacle: Readonly<BoundsRect>,
  exemptStart = false,
  exemptEnd = false,
): Array<readonly [number, number]> => {
  const intervals: Array<[number, number]> = [];

  const visit = (part: CurveSegment, start: number, end: number, depth: number): void => {
    const bounds = getFlowCurveBounds(part);
    if (!doFlowBoundsOverlap(bounds, obstacle)) return;

    const contained =
      bounds.x >= obstacle.x &&
      bounds.y >= obstacle.y &&
      bounds.x + bounds.width <= obstacle.x + obstacle.width &&
      bounds.y + bounds.height <= obstacle.y + obstacle.height;
    if (contained || depth >= MAX_DEPTH || Math.max(bounds.width, bounds.height) <= CURVE_TOLERANCE) {
      const previous = intervals.at(-1);
      if (previous !== undefined && Math.abs(previous[1] - start) <= DEFAULT_EPSILON) previous[1] = end;
      else intervals.push([start, end]);

      return;
    }

    const middle = (start + end) / 2;
    visit(curve.slice(part, 0, 0.5), start, middle, depth + 1);
    visit(curve.slice(part, 0.5, 1), middle, end, depth + 1);
  };

  visit(segment, 0, 1, 0);

  return intervals.filter(([start, end]) => !(exemptStart && start === 0) && !(exemptEnd && end === 1));
};

/** 自动求解对称 `bend` 路由时的候选弯曲角度列表（单位为度），靠前角度在同分时优先选中 */
export const FLOW_BEND_ANGLES: ReadonlyArray<number> = [30, 45, 60];
