import type { ValueOf } from '@retikz/foundation';

/** 内置通用标量映射类型 */
export const BuiltinDataScale = {
  /** 连续线性映射 */
  Linear: 'linear',
  /** 对数映射，输入域须同号且不含 `0` */
  Log: 'log',
  /** 幂函数映射，可通过参数指定指数 */
  Pow: 'pow',
  /** 平方根映射（指数为 `0.5` 的幂映射） */
  Sqrt: 'sqrt',
  /** 对称对数映射，支持跨越 `0` 的正负数值域 */
  Symlog: 'symlog',
  /** 面积比例映射，常用于把数值映射到半径范围 */
  Radial: 'radial',
  /** 时间戳线性映射，输入为毫秒时间戳 */
  Time: 'time',
  /** 离散区间映射，把类别映射到等宽区间并提供 `bandwidth` */
  Band: 'band',
  /** 离散点位映射，把类别映射到等距点位置 */
  Point: 'point',
  /** 离散序数映射，按顺序把类别一一对应到输出值列表 */
  Ordinal: 'ordinal',
  /** 等宽分档映射，把连续输入域均分为与输出范围等长的档位 */
  Quantize: 'quantize',
  /** 分位数分档映射，按样本分布把输入划分为等样本量档位 */
  Quantile: 'quantile',
  /** 显式阈值分档映射，按自定义断点把连续输入映射到离散输出 */
  Threshold: 'threshold',
  /** 连续顺序插值映射，把连续域映射到插值器输出（如渐变色） */
  Sequential: 'sequential',
  /** 发散插值映射，围绕中间枢轴把连续域映射到两端对称插值输出 */
  Diverging: 'diverging',
} as const;

/** 内置通用标量映射类型取值 */
export type BuiltinDataScale = ValueOf<typeof BuiltinDataScale>;
