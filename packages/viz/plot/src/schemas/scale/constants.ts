import type { ValueOf } from '@retikz/foundation';

/**
 * 内置比例尺类型常量
 * @description 成员值即 IR 中 `scale.type` 的判别字符串，也可直接书写对应字面量（如 `'linear'`）
 */
export const BuiltinPlotScale = {
  /** 连续线性映射 */
  Linear: 'linear',
  /** 分类带比例尺：每个类别占据一段等宽区间，常用于柱状图主轴 */
  Band: 'band',
  /** 分类点比例尺：类别落在等距零宽点位上，常用于分类轴上的折线或散点 */
  Point: 'point',
  /** 序数比例尺：将离散类别映射到离散输出值（常用于多系列着色） */
  Ordinal: 'ordinal',
  /** 时间比例尺：映射毫秒时间戳，并按 UTC 可读时间边界生成刻度 */
  Time: 'time',
  /** 对数比例尺：连续对数映射，定义域与输入值必须严格大于 `0` */
  Log: 'log',
  /** 幂比例尺：连续幂次映射 */
  Pow: 'pow',
  /** 平方根比例尺：指数为 `0.5` 的面积感知映射，也是 `size` 通道的默认派生目标，定义域与输入值须大于等于 `0` */
  Sqrt: 'sqrt',
  /** 对称对数比例尺：近零区间线性、尾部对数，可处理跨零或含负值的宽幅数据，仅适用于点图元或路径图元 */
  Symlog: 'symlog',
  /** 径向比例尺：按平方根关系映射半径使编码面积正比于数值，常用于极坐标或玫瑰图 */
  Radial: 'radial',
  /** 连续顺序色阶：将单调连续数值映射到单向色带，常用于连续量或时间着色 */
  Sequential: 'sequential',
  /** 连续发散色阶：将围绕中点的连续数值映射到两侧异色色带，常用于盈亏或偏离均值 */
  Diverging: 'diverging',
  /** 等宽分箱色阶：将连续定义域等宽划分为指定段数并映射为离散颜色 */
  Quantize: 'quantize',
  /** 阈值分箱色阶：按显式升序断点切分并映射为离散颜色，色数须等于断点数加一 */
  Threshold: 'threshold',
  /** 分位分箱色阶：按数据分位数切分为样本数大致相等的离散颜色档位 */
  Quantile: 'quantile',
} as const;

/** 内置比例尺类型集合，用于自定义比例尺排除内置保留标识 */
export const BUILTIN_SCALE_TYPES = new Set<string>(Object.values(BuiltinPlotScale));

/** 连续位置比例尺定义域留白单位常量 */
export const PlotDomainPaddingKind = {
  /** 按比例尺输出范围单位计算留白 */
  Range: 'range',
  /** 按源定义域跨度的比例计算留白 */
  Ratio: 'ratio',
} as const;

/** 内置命名配色方案名 */
export const BuiltinPlotColorScheme = {
  Blues: 'blues',
  Greens: 'greens',
  Greys: 'greys',
  Oranges: 'oranges',
  Purples: 'purples',
  Reds: 'reds',
  Viridis: 'viridis',
  Magma: 'magma',
  Inferno: 'inferno',
  Plasma: 'plasma',
  Cividis: 'cividis',
  Turbo: 'turbo',
  BrBG: 'brbg',
  PRGn: 'prgn',
  PiYG: 'piyg',
  PuOr: 'puor',
  RdBu: 'rdbu',
  RdGy: 'rdgy',
  RdYlBu: 'rdylbu',
  RdYlGn: 'rdylgn',
  Spectral: 'spectral',
} as const;

/** 内置比例尺类型取值 */
export type BuiltinPlotScale = ValueOf<typeof BuiltinPlotScale>;

/** 内置命名配色方案名取值 */
export type BuiltinPlotColorScheme = ValueOf<typeof BuiltinPlotColorScheme>;

/** 位置比例尺定义域留白单位取值 */
export type PlotDomainPaddingKind = ValueOf<typeof PlotDomainPaddingKind>;
