import type { Position } from '../primitives';

/** 以中心坐标和可选旋转弧度描述的几何形状基类（矩形、圆、椭圆、菱形共用） */
export type CenteredShape = {
  /** 中心横坐标 */
  x: number;
  /** 中心纵坐标 */
  y: number;
  /**
   * 绕中心旋转的弧度
   * @default 0
   */
  rotate?: number;
};

/**
 * 将形状本地坐标（以形状中心为原点）转换为世界坐标
 * @description `rotate` 为 0 或省略时仅平移，否则先绕原点旋转再平移到形状中心
 * @param shape 形状中心与可选旋转弧度
 * @param local 形状本地坐标
 * @returns 对应的世界坐标
 */
export const localToWorld = (shape: CenteredShape, local: Position): Position => {
  const angle = shape.rotate ?? 0;
  if (angle === 0) return [shape.x + local[0], shape.y + local[1]];

  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  return [shape.x + local[0] * cos - local[1] * sin, shape.y + local[0] * sin + local[1] * cos];
};

/**
 * 将世界坐标转换为形状本地坐标（`localToWorld` 的逆变换）
 * @param shape 形状中心与可选旋转弧度
 * @param world 待转换的世界坐标
 * @returns 以形状中心和旋转为基准的本地坐标
 */
export const worldToLocal = (shape: CenteredShape, world: Position): Position => {
  const tx = world[0] - shape.x;
  const ty = world[1] - shape.y;
  const angle = shape.rotate ?? 0;
  if (angle === 0) return [tx, ty];

  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  return [tx * cos + ty * sin, -tx * sin + ty * cos];
};
