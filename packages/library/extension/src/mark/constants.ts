import type { ValueOf } from '@retikz/foundation';

/** 扩展包内置的路径标记名称常量，用于在路径装饰与 Core 注册表中标识对应标记 */
export const BuiltinExtensionMarkName = {
  /** 圆内加号标记，外圆内含水平与垂直交叉线 */
  Oplus: 'oplus',
  /** 圆内叉号标记，外圆内含两条对角交叉线 */
  Otimes: 'otimes',
  /** 辐射米字星标记，支持 6 条或 8 条过中心射线 */
  Asterisk: 'asterisk',
  /** 沿路径切向延伸的水平短横标记 */
  Dash: 'dash',
  /** 仅描边的空心五角星标记 */
  OpenStar: 'openStar',
  /** 垂直或倾斜穿过路径的平行刻度线标记，支持 1 至 3 条 */
  Ticks: 'ticks',
  /** 沿路径方向排列的单重或多重折角记号 */
  Chevrons: 'chevrons',
  /** 顶点朝向路径正方向的居中实心正三角形标记 */
  Triangle: 'triangle',
  /** 顶点朝向路径正方向的居中空心正三角形标记 */
  OpenTriangle: 'openTriangle',
  /** 居中实心正五边形标记 */
  Pentagon: 'pentagon',
  /** 居中空心正五边形标记 */
  OpenPentagon: 'openPentagon',
  /** 一半填充、外圈描边的半填充圆标记 */
  HalfCircle: 'halfCircle',
  /** 外空心圆环与内实心圆点组成的靶点标记 */
  Bullseye: 'bullseye',
  /** 成对并列的路径断口标记，支持波浪线与折线两种样式 */
  BreakMark: 'breakMark',
} as const;

/** 扩展包内置路径标记名称的联合类型 */
export type BuiltinExtensionMarkName = ValueOf<typeof BuiltinExtensionMarkName>;
