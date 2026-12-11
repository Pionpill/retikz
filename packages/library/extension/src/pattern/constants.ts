import type { ValueOf } from '@retikz/foundation';

/** Extension 提供的可选填充图案 provider 名称 */
export const BuiltinExtensionPatternName = {
  /** 2×2 交替棋盘格 */
  Checkerboard: 'checkerboard',
  /** 错行砌砖线框 */
  Bricks: 'bricks',
  /** 45° 错位点阵 */
  StaggeredDots: 'staggeredDots',
  /** 五角星平铺 */
  Stars: 'stars',
  /** 蜂窝六边形网格 */
  Honeycomb: 'honeycomb',
  /** 连续波浪纹 */
  Waves: 'waves',
  /** 锯齿人字折线纹 */
  Chevron: 'chevron',
  /** 三角网格 */
  Triangles: 'triangles',
  /** 十字平铺 */
  Crosses: 'crosses',
} as const;

/** Extension 填充图案 provider 名称取值 */
export type BuiltinExtensionPatternName = ValueOf<typeof BuiltinExtensionPatternName>;
