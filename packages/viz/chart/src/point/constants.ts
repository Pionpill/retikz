import type { ValueOf } from '@retikz/foundation';

/** Point family 的稳定 family 标识 */
export const ChartFamily = {
  /** 点图家族标识 */
  Point: 'point',
} as const;

/** Point family 标识取值 */
export type ChartFamily = ValueOf<typeof ChartFamily>;

/** Point family 下各图表的全局唯一 `chartType` 标识 */
export const ChartType = {
  /** 气泡图 */
  Bubble: 'bubble',
  /** 连接散点图 */
  ConnectedScatter: 'connected-scatter',
  /** 回归图 */
  Regression: 'regression',
  /** 范围点图 */
  RangedDot: 'ranged-dot',
  /** 散点图 */
  Scatter: 'scatter',
  /** 条带图 */
  Strip: 'strip',
} as const;

/** Point family 下的 `chartType` 标识取值 */
export type ChartType = ValueOf<typeof ChartType>;
