import type { Position } from '@retikz/math';

/**
 * 极坐标点：相对参考原点的角度与半径偏移
 * @description IR 中保留极坐标形态，编译阶段统一解析为笛卡尔坐标；`origin` 可引用节点 ID、坐标元组或嵌套极坐标
 */
export type SharedPolarPosition = {
  /**
   * 极坐标参考原点（节点 ID、笛卡尔坐标或嵌套极坐标）
   * @default [0, 0]
   */
  origin?: string | Position | SharedPolarPosition;
  /** 角度（度），从 `+x` 轴起算，`90°` 指向 `+y`（屏幕下方） */
  angle: number;
  /** 距原点的半径距离 */
  radius: number;
};

/**
 * 判断值是否为笛卡尔坐标元组 `[x, y]`
 * @param value 待判断的值
 * @returns 为长度为 2 的数字数组时返回 `true` 并收窄类型为 `Position`
 */
export const isPositionTuple = (value: unknown): value is Position =>
  Array.isArray(value) && value.length === 2 && typeof value[0] === 'number' && typeof value[1] === 'number';
