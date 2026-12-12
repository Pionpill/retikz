import type { ValueOf } from '@retikz/foundation';

/** 流带中心线标签相对于流带轮廓的放置位置 */
export const RibbonLabelPlacement = {
  /** 将标签放置在流带轮廓外部 */
  Outside: 'outside',
  /** 将标签放置在流带轮廓内部 */
  Inside: 'inside',
} as const;

/** 流带标签放置位置联合类型，取值见 `RibbonLabelPlacement` */
export type RibbonLabelPlacement = ValueOf<typeof RibbonLabelPlacement>;

/** 流带轮廓的构造模式 */
export const RibbonMode = {
  /** 由开放中心线路径与宽度规则自动生成左右边界轮廓 */
  Centerline: 'centerline',
  /** 直接使用作者显式提供的上下两条边界路径闭合形成流带 */
  Boundary: 'boundary',
} as const;

/** 中心线模式下流带宽度相对中心线行进方向的横向对齐方式 */
export const RibbonAlignment = {
  /** 宽度均匀分布在中心线两侧 */
  Center: 'center',
  /** 全部宽度位于中心线行进方向的左侧 */
  Left: 'left',
  /** 全部宽度位于中心线行进方向的右侧 */
  Right: 'right',
} as const;

/** 内置流带端帽名称常量，可在端点 `cap.name` 中直接引用 */
export const BuiltinRibbonCap = {
  /** 按端面局部圆心、半径和扫掠范围绘制的圆弧端帽 */
  Arc: 'arc',
  /** 在端面处直接直线封口，不沿路径方向外延 */
  Butt: 'butt',
  /** 以端面中点为圆心、半宽为半径向外绘制的半圆端帽 */
  Round: 'round',
  /** 沿端点外向延伸半个端面宽度后以直线封口的方形端帽 */
  Square: 'square',
} as const;

/** 圆弧端帽在端面两个接点之间的弧段扫掠方式 */
export const RibbonArcCapSweep = {
  /** 取两个接点之间的较短圆弧（劣弧） */
  Short: 'short',
  /** 取两个接点之间的较长圆弧（优弧） */
  Long: 'long',
} as const;

/** 多控制点宽度规则（`stops`）在相邻控制点之间的插值方式 */
export const RibbonWidthInterpolation = {
  /** 相邻控制点之间线性过渡 */
  Linear: 'linear',
  /** 相邻控制点之间平滑曲线过渡 */
  Smooth: 'smooth',
  /** 保持前一个控制点宽度直到下一控制点处阶梯跳变 */
  Step: 'step',
} as const;

/** 首尾渐变宽度规则（`taper`）沿中心线弧长的插值方式 */
export const RibbonTaperInterpolation = {
  /** 从起点宽度到终点宽度线性过渡 */
  Linear: 'linear',
  /** 从起点宽度到终点宽度平滑曲线过渡 */
  Smooth: 'smooth',
} as const;

/** 内置流带宽度函数名称常量，可在 `profile` 宽度规则中直接引用 */
export const BuiltinRibbonWidthProfile = {
  /** 中部鼓起或收缩的正弦半波宽度曲线 */
  Bulge: 'bulge',
} as const;

/** 流带轮廓构造模式联合类型，取值见 `RibbonMode` */
export type RibbonMode = ValueOf<typeof RibbonMode>;

/** 流带横向对齐方式联合类型，取值见 `RibbonAlignment` */
export type RibbonAlignment = ValueOf<typeof RibbonAlignment>;

/** 内置流带端帽名称联合类型，取值见 `BuiltinRibbonCap` */
export type BuiltinRibbonCap = ValueOf<typeof BuiltinRibbonCap>;

/** 圆弧端帽扫掠方式联合类型，取值见 `RibbonArcCapSweep` */
export type RibbonArcCapSweep = ValueOf<typeof RibbonArcCapSweep>;

/** 多控制点宽度插值方式联合类型，取值见 `RibbonWidthInterpolation` */
export type RibbonWidthInterpolation = ValueOf<typeof RibbonWidthInterpolation>;

/** 首尾渐变宽度插值方式联合类型，取值见 `RibbonTaperInterpolation` */
export type RibbonTaperInterpolation = ValueOf<typeof RibbonTaperInterpolation>;

/** 内置流带宽度函数名称联合类型，取值见 `BuiltinRibbonWidthProfile` */
export type BuiltinRibbonWidthProfile = ValueOf<typeof BuiltinRibbonWidthProfile>;
