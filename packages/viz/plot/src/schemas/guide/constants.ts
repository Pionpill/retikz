import { PathLabelPosition } from '@retikz/core';
import type { ValueOf } from '@retikz/foundation';

/**
 * 引导组件（Guide）类型常量
 * @description 成员值即 IR 中 `guide.type` 的判别字符串，也可直接书写对应字面量（如 `'axis'`），用于将比例尺可视化为坐标轴或图例
 */
export const PlotGuide = {
  /** 坐标轴：包含轴线、刻度、刻度标签与可选对齐网格 */
  Axis: 'axis',
  /** 图例：将颜色、尺寸、透明度或形状等非位置比例尺可视化为色块、连续色带、分箱或分级符号 */
  Legend: 'legend',
} as const;

/**
 * 坐标轴放置方式常量
 * @description `auto` 由坐标系按维度推断；`side` 放置在绘图区四边；`edge` 放置在坐标系原生边上；`origin` 穿过另一维度的指定数据值
 */
export const AxisPlacementKind = {
  /** 由坐标系和绑定维度自动推断 */
  Auto: 'auto',
  /** 放置在绘图区的四个方位边之一 */
  Side: 'side',
  /** 放置在坐标系原生边上，适用于自定义坐标系 */
  Edge: 'edge',
  /** 穿过另一维度的指定数据值，仅笛卡尔坐标轴支持 */
  Origin: 'origin',
} as const;

/**
 * 笛卡尔式四方向坐标轴位置常量
 * @description 仅表达 `top`、`right`、`bottom`、`left` 四个方位；非四边形坐标系应使用 `auto` 或 `edge`
 */
export const AxisCardinalSide = {
  /** 绘图区上边 */
  Top: 'top',
  /** 绘图区右边 */
  Right: 'right',
  /** 绘图区下边 */
  Bottom: 'bottom',
  /** 绘图区左边 */
  Left: 'left',
} as const;

/** 坐标轴基线范围关键字常量 */
export const AxisLineExtentTarget = {
  /** 覆盖完整绘图区范围 */
  PlotArea: 'plotArea',
} as const;

/**
 * 坐标轴网格投放模式
 * @description `local` 只投放到坐标轴绑定的坐标视图；`all` 投放到组合结构选中的坐标视图；`selected` 使用显式选择器
 */
export const AxisGridApplyTo = {
  /** 只投放到坐标轴绑定的坐标视图 */
  Local: 'local',
  /** 投放到组合结构选中的所有坐标视图 */
  All: 'all',
  /** 不为该坐标轴投放网格 */
  None: 'none',
  /** 只投放到选择器命中的坐标视图、分面面板或轨道 */
  Selected: 'selected',
} as const;

/** 固定间隔刻度来源类型常量 */
export const GuideTickIntervalKind = {
  /** 数值轴按固定数值步长生成刻度 */
  Number: 'number',
  /** 时间轴按固定 UTC 时间单位生成刻度 */
  Time: 'time',
  /** 分类型轴按类别序号间隔抽取刻度 */
  Category: 'category',
} as const;

/** 时间刻度间隔单位常量 */
export const GuideTickTimeUnit = {
  Millisecond: 'millisecond',
  Second: 'second',
  Minute: 'minute',
  Hour: 'hour',
  Day: 'day',
  Week: 'week',
  Month: 'month',
  Quarter: 'quarter',
  Year: 'year',
} as const;

/** 刻度可见密度策略常量 */
export const AxisTickDensityKind = {
  /** 保留全部候选刻度 */
  All: 'all',
  /** 对候选刻度执行确定性抽样 */
  Sample: 'sample',
} as const;

/** 刻度标记形态常量 */
export const AxisTickMarkKind = {
  /** 短线刻度标记 */
  Line: 'line',
  /** 圆形刻度标记 */
  Circle: 'circle',
  /** 方形刻度标记 */
  Square: 'square',
  /** 三角形刻度标记 */
  Triangle: 'triangle',
  /** 菱形刻度标记 */
  Diamond: 'diamond',
  /** 自定义 Core Node 形状刻度标记 */
  Custom: 'custom',
} as const;

/** 刻度端点避让影响范围常量 */
export const AxisTickEndpointAffect = {
  /** 只隐藏刻度标记，保留刻度标签与网格 */
  Mark: 'mark',
  /** 同时隐藏刻度标记与刻度标签，网格仍使用原刻度来源 */
  MarkAndLabel: 'mark-and-label',
} as const;

/** 形状刻度标记方向策略常量 */
export const AxisTickShapeOrientation = {
  /** 沿刻度外法线方向 */
  Outward: 'outward',
  /** 沿刻度内法线方向 */
  Inward: 'inward',
  /** 沿轴线切向 */
  Axis: 'axis',
  /** 使用显式 `rotate` 角度或 `0` */
  Fixed: 'fixed',
} as const;

/** 刻度标签重叠隐藏策略常量 */
export const AxisTickLabelHideStrategy = {
  /** 顺序扫描，保留不与上一个可见标签重叠的标签 */
  Greedy: 'greedy',
  /** 按等间隔步长隔项隐藏，重叠时逐步扩大步长 */
  Parity: 'parity',
} as const;

/** 刻度标签超出轴范围时的处理策略常量 */
export const AxisTickLabelOverflow = {
  /** 允许超出轴范围 */
  Allow: 'allow',
  /** 超出容忍范围时隐藏 */
  Hide: 'hide',
  /** 将首尾附近的标签推回轴范围内 */
  Flush: 'flush',
} as const;

/** 坐标轴标题沿轴线的定位常量，复用 Core 路径标签位置词表 */
export const AxisTitlePlacementKeyword = PathLabelPosition;

/** 坐标轴标题沿轴向的对齐锚点常量 */
export const AxisTitleAnchor = {
  /** 由坐标轴和标题位置自动推导 */
  Auto: 'auto',
  /** 沿轴线负方向一侧对齐 */
  Start: 'start',
  /** 居中对齐 */
  Center: 'center',
  /** 沿轴线正方向一侧对齐 */
  End: 'end',
} as const;

/** 坐标轴标题纵向基线锚点常量 */
export const AxisTitleBaseline = {
  /** 文本顶部对齐锚点 */
  Top: 'top',
  /** 文本垂直居中对齐锚点 */
  Middle: 'middle',
  /** 文本底部对齐锚点 */
  Bottom: 'bottom',
} as const;

/** 坐标轴标题旋转策略常量 */
export const AxisTitleOrientation = {
  /** 使用坐标系和轴位置推导的默认旋转 */
  Auto: 'auto',
  /** 强制标题水平显示 */
  Horizontal: 'horizontal',
  /** 标题沿轴线切向显示 */
  Axis: 'axis',
} as const;

/** 坐标轴交叉值处刻度标记显示策略常量 */
export const AxisCrossingTickPolicy = {
  /** 显示交叉值处的刻度标记 */
  Show: 'show',
  /** 隐藏交叉值处的刻度标记 */
  Hide: 'hide',
} as const;

/** 坐标轴交叉值处刻度标签显示策略常量 */
export const AxisCrossingLabelPolicy = {
  /** 显示交叉值处的刻度标签 */
  Show: 'show',
  /** 隐藏交叉值处的刻度标签 */
  Hide: 'hide',
  /** 将交叉值处的刻度标签放置在交叉点角落 */
  Corner: 'corner',
} as const;

/** 坐标轴交叉值标签的角落位置常量 */
export const AxisCrossingCorner = {
  /** 左上角 */
  TopLeft: 'top-left',
  /** 右上角 */
  TopRight: 'top-right',
  /** 左下角 */
  BottomLeft: 'bottom-left',
  /** 右下角 */
  BottomRight: 'bottom-right',
} as const;

/**
 * 图例放置位置常量
 * @description 决定图例在绘图区哪一侧预留布局带；省略时默认放置在 `right`
 */
export const LegendPosition = {
  /** 绘图区右侧 */
  Right: 'right',
  /** 绘图区左侧 */
  Left: 'left',
  /** 绘图区上方 */
  Top: 'top',
  /** 绘图区下方 */
  Bottom: 'bottom',
} as const;

/**
 * 图例条目排布方向常量
 * @description 省略时按图例位置推导：位于左右两侧时默认 `vertical`，位于上下两侧时默认 `horizontal`
 */
export const LegendOrient = {
  /** 纵向堆叠（条目自上而下排列） */
  Vertical: 'vertical',
  /** 横向排布（条目自左而右排列） */
  Horizontal: 'horizontal',
} as const;

/**
 * 图例符号尺寸适配策略常量
 * @description `fit` 将尺寸图例的符号缩放到 `symbolSize` 盒内；`preserve` 保留通道描述符给出的原始半径
 */
export const LegendSymbolFit = {
  /** 缩放适配到图例符号盒内 */
  Fit: 'fit',
  /** 保留通道描述符原始半径 */
  Preserve: 'preserve',
} as const;

/** 引导组件类型取值 */
export type PlotGuide = ValueOf<typeof PlotGuide>;

/** 坐标轴放置方式取值 */
export type AxisPlacementKind = ValueOf<typeof AxisPlacementKind>;

/** 笛卡尔式四方向坐标轴位置取值 */
export type AxisCardinalSide = ValueOf<typeof AxisCardinalSide>;

/** 坐标轴网格投放模式取值 */
export type AxisGridApplyTo = ValueOf<typeof AxisGridApplyTo>;

/** 坐标轴基线范围关键字取值 */
export type AxisLineExtentTarget = ValueOf<typeof AxisLineExtentTarget>;

/** 固定间隔刻度来源类型取值 */
export type GuideTickIntervalKind = ValueOf<typeof GuideTickIntervalKind>;

/** 时间刻度间隔单位取值 */
export type GuideTickTimeUnit = ValueOf<typeof GuideTickTimeUnit>;

/** 刻度可见密度策略取值 */
export type AxisTickDensityKind = ValueOf<typeof AxisTickDensityKind>;

/** 刻度标记形态取值 */
export type AxisTickMarkKind = ValueOf<typeof AxisTickMarkKind>;

/** 刻度端点避让影响范围取值 */
export type AxisTickEndpointAffect = ValueOf<typeof AxisTickEndpointAffect>;

/** 形状刻度标记方向策略取值 */
export type AxisTickShapeOrientation = ValueOf<typeof AxisTickShapeOrientation>;

/** 刻度标签重叠隐藏策略取值 */
export type AxisTickLabelHideStrategy = ValueOf<typeof AxisTickLabelHideStrategy>;

/** 刻度标签越界处理策略取值 */
export type AxisTickLabelOverflow = ValueOf<typeof AxisTickLabelOverflow>;

/** 坐标轴标题沿轴线的定位常量取值 */
export type AxisTitlePlacementKeyword = ValueOf<typeof AxisTitlePlacementKeyword>;

/** 坐标轴标题对齐锚点取值 */
export type AxisTitleAnchor = ValueOf<typeof AxisTitleAnchor>;

/** 坐标轴标题纵向基线锚点取值 */
export type AxisTitleBaseline = ValueOf<typeof AxisTitleBaseline>;

/** 坐标轴标题旋转策略取值 */
export type AxisTitleOrientation = ValueOf<typeof AxisTitleOrientation>;

/** 坐标轴交叉值处刻度标记策略取值 */
export type AxisCrossingTickPolicy = ValueOf<typeof AxisCrossingTickPolicy>;

/** 坐标轴交叉值处刻度标签策略取值 */
export type AxisCrossingLabelPolicy = ValueOf<typeof AxisCrossingLabelPolicy>;

/** 坐标轴交叉值标签角落位置取值 */
export type AxisCrossingCorner = ValueOf<typeof AxisCrossingCorner>;

/** 图例放置位置取值 */
export type LegendPosition = ValueOf<typeof LegendPosition>;

/** 图例条目排布方向取值 */
export type LegendOrient = ValueOf<typeof LegendOrient>;

/** 图例符号尺寸适配策略取值 */
export type LegendSymbolFit = ValueOf<typeof LegendSymbolFit>;
