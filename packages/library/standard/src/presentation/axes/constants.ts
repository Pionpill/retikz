import type { ValueOf } from '@retikz/foundation';

/** 坐标轴两端箭头的放置模式 */
export const AxesArrowMode = {
  /** 两端均不绘制箭头 */
  None: 'none',
  /** 仅在坐标轴正方向端点绘制箭头 */
  Positive: 'positive',
  /** 仅在坐标轴负方向端点绘制箭头 */
  Negative: 'negative',
  /** 在坐标轴正负两端均绘制箭头 */
  Both: 'both',
} as const;

/** 按固定间距生成刻度时覆盖的半轴范围 */
export const AxesTickExtent = {
  /** 仅在正半轴生成刻度 */
  Positive: 'positive',
  /** 仅在负半轴生成刻度 */
  Negative: 'negative',
  /** 在正负两条半轴上均生成刻度 */
  Both: 'both',
} as const;

/** 刻度短线相对坐标轴垂直伸出的方向 */
export const AxesTickSide = {
  /** 朝垂直坐标轴的正侧伸出（横轴向上，纵轴向右） */
  Positive: 'positive',
  /** 朝垂直坐标轴的负侧伸出（横轴向下，纵轴向左） */
  Negative: 'negative',
  /** 沿轴线两侧对称平分伸出 */
  Both: 'both',
} as const;

/** 坐标轴刻度的生成来源类型 */
export const AxesTickSourceKind = {
  /** 按固定步长自动枚举刻度 */
  Spacing: 'spacing',
  /** 使用显式指定的刻度值列表 */
  Values: 'values',
} as const;

/** 坐标轴名称标签所在的轴端方向 */
export const AxesLabelEnd = {
  /** 放置在坐标轴正方向端点外侧 */
  Positive: 'positive',
  /** 放置在坐标轴负方向端点外侧 */
  Negative: 'negative',
} as const;

/** 坐标轴两端箭头放置模式的联合类型 */
export type AxesArrowMode = ValueOf<typeof AxesArrowMode>;

/** 规则刻度覆盖半轴范围的联合类型 */
export type AxesTickExtent = ValueOf<typeof AxesTickExtent>;

/** 刻度短线伸出侧方向的联合类型 */
export type AxesTickSide = ValueOf<typeof AxesTickSide>;

/** 坐标轴刻度来源类型的联合类型 */
export type AxesTickSourceKind = ValueOf<typeof AxesTickSourceKind>;

/** 坐标轴名称标签所在轴端的联合类型 */
export type AxesLabelEnd = ValueOf<typeof AxesLabelEnd>;
