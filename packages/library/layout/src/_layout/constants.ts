import type { ValueOf } from '@retikz/foundation';

/** Layout 复合组件在 Core 中注册使用的命名空间 */
export const LAYOUT_NAMESPACE = 'layout' as const;

/** 容器在单条物理轴上的尺寸策略种类 */
export const LayoutAxisSizeKind = {
  /** 根据子内容尺寸贡献决定容器尺寸 */
  Content: 'content',
  /** 使用作者显式指定的固定尺寸 */
  Fixed: 'fixed',
  /** 填满父布局提供的有限可用空间 */
  Fill: 'fill',
} as const;

/** 布局子项所属容器的种类标识 */
export const LayoutItemKind = {
  /** 弹性布局容器 */
  Flex: 'flex',
  /** 网格布局容器 */
  Grid: 'grid',
  /** 叠层布局容器 */
  Overlay: 'overlay',
} as const;

/** 子项在物理轴上的基础对齐方式 */
export const LayoutAlignment = {
  /** 与轴起始边对齐 */
  Start: 'start',
  /** 在轴上居中对齐 */
  Center: 'center',
  /** 与轴结束边对齐 */
  End: 'end',
  /** 沿轴拉伸以填满可用空间 */
  Stretch: 'stretch',
} as const;

/** 支持首行和末行基线的子项对齐方式 */
export const LayoutAlignmentWithBaseline = {
  ...LayoutAlignment,
  /** 与首行基线对齐 */
  FirstBaseline: 'first-baseline',
  /** 与末行基线对齐 */
  LastBaseline: 'last-baseline',
} as const;

/** 沿物理轴分配剩余空间的方式，拉伸作用于可伸展的行或轨道 */
export const LayoutDistribution = {
  ...LayoutAlignment,
  /** 首尾紧贴容器边界，仅在相邻项之间均分剩余空间 */
  SpaceBetween: 'space-between',
  /** 在每个子项两侧分配等量剩余空间，两端空间为项间空间的一半 */
  SpaceAround: 'space-around',
  /** 在相邻项之间与容器两端均分等量剩余空间 */
  SpaceEvenly: 'space-evenly',
} as const;

/** 内容超出容器分配区域时的视觉溢出策略 */
export const LayoutOverflow = {
  /** 保留并绘制超出容器分配边界的内容 */
  Visible: 'visible',
  /** 按容器分配边界裁剪超出部分的内容 */
  Clip: 'clip',
} as const;

/** 布局产物中间距区域的语义类型 */
export const LayoutSpacingKind = {
  /** 由布局配置指定的相邻项固定间距 */
  Gap: 'gap',
  /** 由剩余空间分布规则产生的弹性间距 */
  Distributed: 'distributed',
} as const;

/** 单轴容器尺寸策略取值 */
export type LayoutAxisSizeKind = ValueOf<typeof LayoutAxisSizeKind>;

/** 布局子项所属容器种类取值 */
export type LayoutItemKind = ValueOf<typeof LayoutItemKind>;

/** 子项基础对齐方式取值 */
export type LayoutAlignment = ValueOf<typeof LayoutAlignment>;

/** 包含基线对齐的子项对齐方式取值 */
export type LayoutAlignmentWithBaseline = ValueOf<typeof LayoutAlignmentWithBaseline>;

/** 剩余空间分布方式取值 */
export type LayoutDistribution = ValueOf<typeof LayoutDistribution>;

/** 容器视觉溢出策略取值 */
export type LayoutOverflow = ValueOf<typeof LayoutOverflow>;

/** 布局产物中间距区域的语义类型取值 */
export type LayoutSpacingKind = ValueOf<typeof LayoutSpacingKind>;
