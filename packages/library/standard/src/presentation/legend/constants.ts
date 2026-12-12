import type { ValueOf } from '@retikz/foundation';

/** 图例内容形态枚举，用于区分离散图例项列表与连续色带刻度 */
export const LegendContentKind = {
  /** 离散条目形态，由多个独立的样本与标签项组成 */
  Items: 'items',
  /** 连续色带形态，由单个连续视觉样本及沿主轴分布的刻度组成 */
  Ramp: 'ramp',
} as const;

/** 图例正文的主轴排列方向枚举 */
export const LegendDirection = {
  /** 沿纵轴自上而下排列 */
  Vertical: 'vertical',
  /** 沿横轴自左向右排列 */
  Horizontal: 'horizontal',
} as const;

/** 离散图例项在主轴空间受限时的换行或换列策略 */
export const LegendWrap = {
  /** 始终保持单行或单列，不换行或换列 */
  NoWrap: 'nowrap',
  /** 主轴空间不足时自动折分到新的行或列 */
  Wrap: 'wrap',
} as const;

/** 离散图例项内样本与标签沿纵轴的对齐方式 */
export const LegendSampleAlignment = {
  /** 顶部对齐 */
  Start: 'start',
  /** 垂直居中对齐 */
  Center: 'center',
  /** 底部对齐 */
  End: 'end',
} as const;

/** 图例内容形态联合类型 */
export type LegendContentKind = ValueOf<typeof LegendContentKind>;

/** 图例主轴排列方向联合类型 */
export type LegendDirection = ValueOf<typeof LegendDirection>;

/** 离散图例换行策略联合类型 */
export type LegendWrap = ValueOf<typeof LegendWrap>;

/** 离散图例样本与标签纵轴对齐方式联合类型 */
export type LegendSampleAlignment = ValueOf<typeof LegendSampleAlignment>;
