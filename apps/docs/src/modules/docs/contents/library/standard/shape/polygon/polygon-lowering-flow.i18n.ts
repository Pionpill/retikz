import type { Lang } from '@/i18n';

export const polygonLoweringFlowI18n = {
  zh: {
    radiusInput: ['center + radius', '直接使用外接半径 R'],
    sideInput: ['center + sideLength', '由边长反算外接半径 R'],
    angleInput: ['sides + rotate', '边数与起始角（默认 -90°）'],
    vertices: ['计算正多边形顶点环', '角度与旋转一次性计入坐标'],
    path: ['闭合 Core Path', 'move + (sides - 1) line + cycle'],
  },
  en: {
    radiusInput: ['center + radius', 'uses circumradius R directly'],
    sideInput: ['center + sideLength', 'derives R from side length'],
    angleInput: ['sides + rotate', 'vertex count & start angle (-90°)'],
    vertices: ['Compute vertex ring', 'rotation baked into vertices'],
    path: ['Closed Core Path', 'move + (sides - 1) line + cycle'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
