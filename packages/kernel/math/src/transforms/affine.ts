import type { Position } from '../primitives';

/** SVG / Canvas 同序的二维仿射矩阵 `[a,b,c,d,e,f]` */
export type AffineMatrix = readonly [number, number, number, number, number, number];

/** 运行时不可变的二维仿射单位矩阵 */
export const AFFINE_IDENTITY: AffineMatrix = Object.freeze([1, 0, 0, 1, 0, 0]);

/**
 * 复合二维仿射矩阵
 * @description 返回 `outer × inner`，即对点先应用 `inner`，再应用 `outer`
 * @param outer 后应用的外层矩阵
 * @param inner 先应用的内层矩阵
 */
export const multiplyAffine = (outer: AffineMatrix, inner: AffineMatrix): AffineMatrix => [
  outer[0] * inner[0] + outer[2] * inner[1],
  outer[1] * inner[0] + outer[3] * inner[1],
  outer[0] * inner[2] + outer[2] * inner[3],
  outer[1] * inner[2] + outer[3] * inner[3],
  outer[0] * inner[4] + outer[2] * inner[5] + outer[4],
  outer[1] * inner[4] + outer[3] * inner[5] + outer[5],
];

/**
 * 按 SVG / Canvas 六元组公式把二维点映射到新坐标
 * @param matrix 待计算的二维仿射矩阵
 * @param point 待映射的二维点
 */
export const applyAffine = (matrix: AffineMatrix, point: Position): Position => [
  matrix[0] * point[0] + matrix[2] * point[1] + matrix[4],
  matrix[1] * point[0] + matrix[3] * point[1] + matrix[5],
];

/**
 * 判断二维仿射矩阵是否由有限数值组成且在自身尺度下数值可逆
 * @param matrix 待计算的二维仿射矩阵
 */
export const isFiniteNonSingularAffine = (matrix: AffineMatrix): boolean => {
  if (!matrix.every(Number.isFinite)) return false;
  const magnitude = Math.max(Math.abs(matrix[0]), Math.abs(matrix[1]), Math.abs(matrix[2]), Math.abs(matrix[3]));
  if (magnitude === 0) return false;
  const determinant =
    (matrix[0] / magnitude) * (matrix[3] / magnitude) - (matrix[1] / magnitude) * (matrix[2] / magnitude);
  return Math.abs(determinant) > 1e-12;
};

/**
 * 返回仿射相似变换的统一缩放因子，不符合相似变换时返回 undefined
 * @param matrix 待计算的二维仿射矩阵
 */
export const getAffineSimilarityScale = (matrix: AffineMatrix): number | undefined => {
  if (!isFiniteNonSingularAffine(matrix)) return undefined;

  const firstLength = Math.hypot(matrix[0], matrix[1]);
  const secondLength = Math.hypot(matrix[2], matrix[3]);
  const dot =
    (matrix[0] / firstLength) * (matrix[2] / secondLength) + (matrix[1] / firstLength) * (matrix[3] / secondLength);
  const tolerance = 1e-9 * Math.max(firstLength, secondLength);
  if (!Number.isFinite(tolerance) || Math.abs(firstLength - secondLength) > tolerance || Math.abs(dot) > 1e-9)
    return undefined;

  return firstLength;
};
