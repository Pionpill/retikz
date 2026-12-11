import type { LayoutAlignment, LayoutRect } from '../_layout';

/** 一个已取得 minimum/natural 结构尺寸的布局 child */
export type PairedFlowMeasuredChild = Readonly<{
  /** 子内容的最小结构尺寸 */
  minimum: Readonly<{
    /** 最小结构宽度 */
    width: number;
    /** 最小结构高度 */
    height: number;
  }>;
  /** 子内容的自然结构尺寸 */
  natural: Readonly<{
    /** 自然结构宽度 */
    width: number;
    /** 自然结构高度 */
    height: number;
  }>;
}>;

/** 由主 child 与可选次 child 组成的顺序流 item */
export type PairedFlowItem = Readonly<{
  /** 成对内容项的稳定身份键 */
  key: string;
  /** 对应作者数组的零基索引 */
  sourceIndex: number;
  /** 主内容的最小与自然尺寸测量结果 */
  primary: PairedFlowMeasuredChild;
  /** 可选次内容的最小与自然尺寸测量结果 */
  secondary?: PairedFlowMeasuredChild;
}>;

/** paired flow 的物理方向 */
export type PairedFlowDirection = 'horizontal' | 'vertical';

/** paired flow 的换行策略 */
export type PairedFlowWrap = 'nowrap' | 'wrap';

/** paired flow 支持的次 child 交叉轴对齐方式 */
export type PairedFlowAlignment = Extract<LayoutAlignment, 'start' | 'center' | 'end'>;

/** paired flow 的输入参数 */
export type PairedFlowOptions = Readonly<{
  /** 成对内容流的水平或垂直排布方向 */
  direction: PairedFlowDirection;
  /** 是否允许按可用主轴空间换行 */
  wrap: PairedFlowWrap;
  /** 物理行列方向上的项间距 */
  gap: Readonly<{
    /** 物理行方向的间距 */
    row: number;
    /** 物理列方向的间距 */
    column: number;
  }>;
  /** 同一项主内容与次内容之间的间距 */
  pairGap: number;
  /**
   * 主内容在对应槽位内的对齐方式
   * @default LayoutAlignment.Start
   */
  primaryAlignment?: PairedFlowAlignment;
  /** 次内容在对应槽位内的对齐方式 */
  secondaryAlignment: PairedFlowAlignment;
  /**
   * 次内容交叉轴对齐时参照主内容或完整内容对
   * @default 'primary'
   */
  secondaryAlignmentBasis?: 'primary' | 'pair';
  /** 用于决定换行的有限主轴可用尺寸 */
  availableMainSize?: number;
  /**
   * 将最终结构平移到的局部坐标原点
   * @default { x: 0, y: 0 }
   */
  origin?: Readonly<{
    /** 最终结构原点的水平坐标 */
    x: number;
    /** 最终结构原点的垂直坐标 */
    y: number;
  }>;
}>;

/** paired flow 一条物理 line 的结构结果 */
export type PairedFlowLine = Readonly<{
  /** 当前行包含的输入项索引，保持输入顺序 */
  itemIndexes: ReadonlyArray<number>;
  /** 当前行的最小主轴尺寸 */
  minimumMainSize: number;
  /** 当前行的自然主轴尺寸 */
  naturalMainSize: number;
  /** 当前行的最小交叉轴尺寸 */
  minimumCrossSize: number;
  /** 当前行的自然交叉轴尺寸 */
  naturalCrossSize: number;
  /** 当前行共享的主内容轨道尺寸 */
  primaryTrackSize: number;
}>;

/** paired flow 一个 item 的 primary/secondary 最终 slot */
export type PairedFlowSlot = Readonly<{
  /** 对应作者数组的零基索引 */
  sourceIndex: number;
  /** 主内容的最终结构槽位 */
  primary: LayoutRect;
  /** 次内容的最终结构槽位，无次内容时为 null */
  secondary: LayoutRect | null;
}>;

/** paired flow 的纯布局结果，不包含 replay token 或 Scene 输出 */
export type PairedFlowPlan = Readonly<{
  /** 所有内容槽位的整体结构边界 */
  bounds: LayoutRect;
  /** 按布局行序排列的结构尺寸结果 */
  lines: ReadonlyArray<PairedFlowLine>;
  /** 各内容项的主次槽位及来源索引 */
  slots: ReadonlyArray<PairedFlowSlot>;
  /** 整个内容流的最小主轴尺寸 */
  minimumMainSize: number;
  /** 整个内容流的自然主轴尺寸 */
  naturalMainSize: number;
  /** 整个内容流的最小交叉轴尺寸 */
  minimumCrossSize: number;
  /** 整个内容流的自然交叉轴尺寸 */
  naturalCrossSize: number;
}>;
