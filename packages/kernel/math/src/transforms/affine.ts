import { DEFAULT_EPSILON } from '../constants';
import type { Position } from '../primitives';

/**
 * 与 SVG / Canvas 同序的二维仿射矩阵 `[a, b, c, d, e, f]`
 * @description 将点 `(x, y)` 映射为 `(a*x + c*y + e, b*x + d*y + f)`
 */
export type AffineMatrix = readonly [number, number, number, number, number, number];

/** 运行时不可变的二维仿射单位矩阵 */
export const AFFINE_IDENTITY: AffineMatrix = Object.freeze([1, 0, 0, 1, 0, 0]);

/**
 * 复合两个二维仿射矩阵
 * @description 返回 `outer × inner`，等价于对点先应用 `inner`，再应用 `outer`
 * @param outer 后应用的外层矩阵
 * @param inner 先应用的内层矩阵
 * @returns 复合后的新仿射矩阵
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
 * 使用二维仿射矩阵变换指定坐标点
 * @param matrix 二维仿射矩阵
 * @param point 待变换的二维点
 * @returns 变换后的新坐标点
 */
export const applyAffine = (matrix: AffineMatrix, point: Position): Position => [
  matrix[0] * point[0] + matrix[2] * point[1] + matrix[4],
  matrix[1] * point[0] + matrix[3] * point[1] + matrix[5],
];

/**
 * 判断二维仿射矩阵是否由有限数构成且可逆（行列式绝对值大于 `1e-12`）
 * @param matrix 二维仿射矩阵
 * @returns 矩阵有限且非奇异时返回 `true`
 */
export const isFiniteNonSingularAffine = (matrix: AffineMatrix): boolean => {
  const determinant = matrix[0] * matrix[3] - matrix[1] * matrix[2];
  return matrix.every(Number.isFinite) && Number.isFinite(determinant) && Math.abs(determinant) > 1e-12;
};

/**
 * 提取仿射相似变换的统一缩放因子
 * @description 仅当矩阵表示相似变换（由等比缩放、旋转、平移或镜像组合，无非均匀拉伸与错切）时返回正缩放因子；否则返回 `undefined`
 * @param matrix 二维仿射矩阵
 * @returns 统一缩放因子；非相似变换或奇异矩阵返回 `undefined`
 */
export const getAffineSimilarityScale = (matrix: AffineMatrix): number | undefined => {
  if (!isFiniteNonSingularAffine(matrix)) return undefined;

  const firstLength = Math.hypot(matrix[0], matrix[1]);
  const secondLength = Math.hypot(matrix[2], matrix[3]);
  const dot = matrix[0] * matrix[2] + matrix[1] * matrix[3];
  const tolerance = DEFAULT_EPSILON * Math.max(1, firstLength, secondLength);
  if (Math.abs(firstLength - secondLength) > tolerance || Math.abs(dot) > tolerance) return undefined;

  return firstLength;
};
