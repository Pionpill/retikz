import type { ValueOf } from '@retikz/foundation';

/**
 * 内置数据变换类型标识
 * @description 作为数据变换声明的判别字段，由 Schema、定义注册表与诊断消息共用
 */
export const BuiltinDataTransform = {
  /** 按指定字段对数据行排序 */
  Sort: 'sort',
  /** 按分组字段归并数据行并计算统计指标，每组输出一行 */
  Summarize: 'summarize',
  /** 按行选择器在各组中筛选代表行，保留原始行字段与来源标记 */
  Select: 'select',
  /** 按组计算统计指标或选择器标记，并将结果回填至对应原始行 */
  Annotate: 'annotate',
  /** 按分组与系列累加数值，派生堆叠起止区间 `[y0, y1]` */
  Stack: 'stack',
  /** 将连续数值字段划分为若干区间箱，每箱输出区间边界与箱内统计值 */
  Bin: 'bin',
  /** 按组总和对数值字段做比例或百分比归一化 */
  Normalize: 'normalize',
  /** 基于单行源字段派生起止区间 `[start, end]` */
  DeriveInterval: 'derive-interval',
  /** 从数据行中按组配对并生成源-目标关系行 */
  Relate: 'relate',
  /** 基于可序列化随机种子为坐标字段添加确定性抖动偏移 */
  Jitter: 'jitter',
  /** 对连续样本执行一维核密度估计并输出密度采样行 */
  Density: 'density',
  /** 对连续二维样本执行回归平滑或趋势拟合并输出预测采样行 */
  Smooth: 'smooth',
} as const;

/** 内置数据变换保留类型集合，用于外部开放配置排除内置判别值 */
export const RESERVED_TRANSFORM_KINDS: ReadonlySet<string> = new Set(Object.values(BuiltinDataTransform));

/** 堆叠变换的基线偏移策略 */
export const StackOffset = {
  /** 从 0 开始按系列顺序累加各段，生成标准堆叠区间 */
  Zero: 'zero',
  /** 按组总和缩放非负段后从 0 累加，使整组堆叠范围归一到 `0..1`；遇到有限负值时报错 */
  Normalize: 'normalize',
  /** 从 0 开始分别向正负两侧累加正值与负值段 */
  Diverging: 'diverging',
  /** 按系列顺序累加各段，并将整组堆叠范围以 0 为中心对称放置 */
  Center: 'center',
  /** 各段独立从 0 延伸至自身数值，不相互累加 */
  Overlap: 'overlap',
} as const;

/** 配对度量操作类型 */
export const PairMeasureOperationKind = {
  /** 计算目标值与源值的数值差 */
  Difference: 'difference',
} as const;

/** 归一化结果的数值基准 */
export const NormalizeBasis = {
  /** 将非负输入输出为 `0..1` 范围的比例；遇到有限负值时报错 */
  Fraction: 'fraction',
  /** 将非负输入输出为 `0..100` 范围的百分比；遇到有限负值时报错 */
  Percent: 'percent',
} as const;

/** 抖动变换的作用轴 */
export const JitterAxis = {
  /** 仅扰动 `x` 字段 */
  X: 'x',
  /** 仅扰动 `y` 字段 */
  Y: 'y',
  /** 同时扰动 `x` 与 `y` 字段 */
  Both: 'both',
} as const;

/** 核密度估计的带宽策略类型 */
export const DensityBandwidthKind = {
  /** 使用 Silverman 经验法则自动估算带宽 */
  Silverman: 'silverman',
  /** 使用显式指定的固定数值带宽 */
  Value: 'value',
} as const;

/** 内置数据变换类型取值 */
export type BuiltinDataTransform = ValueOf<typeof BuiltinDataTransform>;

/** 堆叠基线偏移策略取值 */
export type StackOffset = ValueOf<typeof StackOffset>;

/** 配对度量操作类型取值 */
export type PairMeasureOperationKind = ValueOf<typeof PairMeasureOperationKind>;

/** 归一化数值基准取值 */
export type NormalizeBasis = ValueOf<typeof NormalizeBasis>;

/** 抖动作用轴取值 */
export type JitterAxis = ValueOf<typeof JitterAxis>;

/** 核密度估计带宽策略取值 */
export type DensityBandwidthKind = ValueOf<typeof DensityBandwidthKind>;
