import type { ValueOf } from '@retikz/foundation';

/** Flow 流程图复合元素的类型标识 */
export const FLOW_TYPE = 'flow' as const;

/** Flow 不可见容器的固定排列方式 */
export const FlowPlacementKind = {
  /** 沿单一轴顺序排列 */
  Linear: 'linear',
  /** 按物理行列共享轨道中心排列 */
  Grid: 'grid',
} as const;

/** Flow 自动布局作用域与线性排列容器的主方向 */
export const FlowDirection = {
  /** 主方向向上 */
  Up: 'up',
  /** 主方向向右 */
  Right: 'right',
  /** 主方向向下 */
  Down: 'down',
  /** 主方向向左 */
  Left: 'left',
} as const;

/** Flow 线性排列容器在交叉轴上的对齐方式 */
export const FlowLayoutAlignment = {
  /** 子项对齐至交叉轴起点 */
  Start: 'start',
  /** 子项在交叉轴居中对齐 */
  Center: 'center',
  /** 子项对齐至交叉轴终点 */
  End: 'end',
} as const;

/** Flow 关系的路径路由策略 */
export const FlowRoutingKind = {
  /** 按显式指定的有序中间点生成平滑样条 */
  Smooth: 'smooth',
  /** 二次贝塞尔曲线；省略控制点时由布局自动求解 */
  Curve: 'curve',
  /** 三次贝塞尔曲线；省略控制点时由布局自动求解 */
  Cubic: 'cubic',
  /** 复用 Core `bend` 语义的常规弯曲曲线 */
  Bend: 'bend',
  /** 直线连接关系端点 */
  Straight: 'straight',
  /** 轴对齐多段正交折线 */
  Orthogonal: 'orthogonal',
  /** 从起点出发先水平后垂直的单折角折线 */
  HorizontalThenVertical: '-|',
  /** 从起点出发先垂直后水平的单折角折线 */
  VerticalThenHorizontal: '|-',
} as const;

/** 同一元素同侧多个关系端点的落点策略 */
export const FlowEndpointOverlap = {
  /** 允许多个端点落在同侧同一位置 */
  Allow: 'allow',
  /** 为该端点在所在侧边分配独立的均分槽位 */
  Separate: 'separate',
} as const;

/** Flow 固定排列方式取值 */
export type FlowPlacementKind = ValueOf<typeof FlowPlacementKind>;

/** Flow 主方向取值 */
export type FlowDirection = ValueOf<typeof FlowDirection>;

/** Flow 交叉轴对齐方式取值 */
export type FlowLayoutAlignment = ValueOf<typeof FlowLayoutAlignment>;

/** Flow 关系路由策略取值 */
export type FlowRoutingKind = ValueOf<typeof FlowRoutingKind>;
