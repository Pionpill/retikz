import { DEFAULT_EPSILON } from '../constants';
import type { InputArcBoundingCandidates, Position } from '../primitives';
import { isAngleWithinArcSweep, RAD_TO_DEG } from '../primitives';

/** 射线与圆弧求交的输入参数 */
export type InputRayArcIntersection = InputArcBoundingCandidates & {
  /** 射线起点 */
  origin: Position;
  /** 射线方向向量，不要求单位化 */
  direction: Position;
  /**
   * 正向参数过滤容差
   * @default DEFAULT_EPSILON
   */
  tolerance?: number;
};

/**
 * 计算射线与圆弧的所有正向交点参数
 * @description 射线方程为 `origin + s * direction`，仅保留 `s > tolerance` 且落入圆弧扫描区间的交点，可通过 `origin + s * direction` 还原交点坐标
 * @param input 射线起点、方向与圆弧参数
 * @returns 按升序排列的正向参数 `s` 列表；方向退化或无交点时返回空数组
 */
export const intersectRayWithArc = ({
  origin,
  direction,
  center,
  radius,
  startAngleDeg,
  endAngleDeg,
  tolerance = DEFAULT_EPSILON,
}: InputRayArcIntersection): Array<number> => {
  const ox = origin[0] - center[0];
  const oy = origin[1] - center[1];
  const directionX = direction[0];
  const directionY = direction[1];
  const a = directionX * directionX + directionY * directionY;
  if (a <= tolerance * tolerance) return [];

  const b = 2 * (ox * directionX + oy * directionY);
  const c = ox * ox + oy * oy - radius * radius;
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return [];

  const discriminantRoot = Math.sqrt(discriminant);
  const roots = [(-b - discriminantRoot) / (2 * a), (-b + discriminantRoot) / (2 * a)];
  const intersections: Array<number> = [];

  for (const rayParameter of roots) {
    if (rayParameter <= tolerance) continue;

    const pointX = ox + rayParameter * directionX;
    const pointY = oy + rayParameter * directionY;
    const angle = Math.atan2(pointY, pointX) * RAD_TO_DEG;
    if (isAngleWithinArcSweep({ startAngleDeg, endAngleDeg, angleDeg: angle })) {
      intersections.push(rayParameter);
    }
  }

  return intersections;
};
