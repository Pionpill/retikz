import type { ValueOf } from '@retikz/foundation';

/** 扩展包内置的填充图案名称常量，用于在填充样式与 Core 注册表中标识对应图案 */
export const BuiltinExtensionPatternName = {
  /** 2×2 交替填充棋盘格图案 */
  Checkerboard: 'checkerboard',
  /** 错行排列的砌砖线框图案 */
  Bricks: 'bricks',
  /** 呈 45 度错位排列的点阵图案 */
  StaggeredDots: 'staggeredDots',
  /** 规则平铺的实心五角星图案 */
  Stars: 'stars',
  /** 无缝衔接的蜂窝六边形网格图案 */
  Honeycomb: 'honeycomb',
  /** 首尾平滑衔接的连续波浪纹图案 */
  Waves: 'waves',
  /** 连续锯齿人字折线纹图案 */
  Chevron: 'chevron',
  /** 无缝衔接的三角形网格图案 */
  Triangles: 'triangles',
  /** 规则平铺的十字线框图案 */
  Crosses: 'crosses',
} as const;

/** 扩展包内置填充图案名称的联合类型 */
export type BuiltinExtensionPatternName = ValueOf<typeof BuiltinExtensionPatternName>;
