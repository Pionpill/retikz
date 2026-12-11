import type { OpenString } from '@retikz/foundation';
import type { infer as ZodInfer, input as ZodInput } from 'zod';

import type { BuiltinPlotScale } from './constants';
import type {
  BandScaleSchema,
  CategoryValueSchema,
  CustomScaleSchema,
  DivergingColorScaleSchema,
  DomainPaddingSchema,
  LinearScaleSchema,
  LogScaleSchema,
  OrdinalScaleSchema,
  PointScaleSchema,
  PowScaleSchema,
  QuantileColorScaleSchema,
  QuantizeColorScaleSchema,
  RadialScaleSchema,
  ScaleOperationSchema,
  ScaleSchema,
  SequentialColorScaleSchema,
  SqrtScaleSchema,
  SymlogScaleSchema,
  ThresholdColorScaleSchema,
  TimeScaleSchema,
} from './schema';

/** 比例尺类型，支持内置名称和已注册的自定义名称 */
export type PlotScaleType = OpenString<BuiltinPlotScale>;

/** 分类标量取值 */
export type IRPlotCategoryValue = ZodInfer<typeof CategoryValueSchema>;

/** 位置比例尺的定义域留白配置 */
export type IRPlotDomainPadding = ZodInfer<typeof DomainPaddingSchema>;

/** 线性比例尺 IR */
export type IRPlotLinearScale = ZodInfer<typeof LinearScaleSchema>;

/** 将离散类别映射为等宽区间的带状比例尺 IR */
export type IRPlotBandScale = ZodInfer<typeof BandScaleSchema>;

/** 将离散类别映射为等距点的点比例尺 IR */
export type IRPlotPointScale = ZodInfer<typeof PointScaleSchema>;

/** 序数比例尺 IR，将离散类别映射到离散视觉输出（如颜色） */
export type IRPlotOrdinalScale = ZodInput<typeof OrdinalScaleSchema>;

/** 时间比例尺 IR，映射毫秒时间戳 */
export type IRPlotTimeScale = ZodInfer<typeof TimeScaleSchema>;

/** 对数比例尺 IR，定义域须全为正数 */
export type IRPlotLogScale = ZodInfer<typeof LogScaleSchema>;

/** 幂比例尺 IR */
export type IRPlotPowScale = ZodInfer<typeof PowScaleSchema>;

/** 平方根比例尺 IR，面积感知且为 `size` 通道默认派生目标 */
export type IRPlotSqrtScale = ZodInfer<typeof SqrtScaleSchema>;

/** 对称对数比例尺 IR，适用于跨零或含负值的宽幅数据 */
export type IRPlotSymlogScale = ZodInfer<typeof SymlogScaleSchema>;

/** 径向比例尺 IR，输出面积感知半径，适用于极坐标或玫瑰图 */
export type IRPlotRadialScale = ZodInfer<typeof RadialScaleSchema>;

/** 连续顺序色阶比例尺 IR */
export type IRPlotSequentialColorScale = ZodInfer<typeof SequentialColorScaleSchema>;

/** 连续发散色阶比例尺 IR，围绕中点向两侧发散 */
export type IRPlotDivergingColorScale = ZodInfer<typeof DivergingColorScaleSchema>;

/** 等宽分箱色阶比例尺 IR */
export type IRPlotQuantizeColorScale = ZodInfer<typeof QuantizeColorScaleSchema>;

/** 阈值分箱色阶比例尺 IR，按自定义升序断点切分颜色档位 */
export type IRPlotThresholdColorScale = ZodInfer<typeof ThresholdColorScaleSchema>;

/** 分位分箱色阶比例尺 IR，按数据分位数切分颜色档位 */
export type IRPlotQuantileColorScale = ZodInfer<typeof QuantileColorScaleSchema>;

/** 内置比例尺联合，包含连续、离散、时间、颜色及分箱映射类型 */
export type IRPlotScale = ZodInput<typeof ScaleSchema>;

/** 自定义比例尺配置，运行时由 `ScaleDefinition` 精确校验并解析 */
export type IRPlotCustomScale = ZodInfer<typeof CustomScaleSchema>;

/** 比例尺操作，包含内置比例尺配置或自定义比例尺配置 */
export type IRPlotScaleOperation = ZodInput<typeof ScaleOperationSchema>;

/** 图元驱动的自动留白配置 */
export type IRPlotMarkDomainPadding = Extract<IRPlotDomainPadding, { kind: 'mark' }>;
