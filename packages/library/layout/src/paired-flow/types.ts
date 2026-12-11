import type { LayoutAlignment, LayoutRect } from '../_layout';

/** 已测得最小与自然结构尺寸的成对内容流子项尺寸信息 */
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

/** 成对内容流中的单个排布项，由主内容与可选的次内容组成 */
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

/** 成对内容流的主排布方向，可选水平按行排布或垂直按列排布 */
export type PairedFlowDirection = 'horizontal' | 'vertical';

/** 成对内容流在超出主轴可用尺寸时的换行或换列策略 */
export type PairedFlowWrap = 'nowrap' | 'wrap';

/** 成对内容流中主内容与次内容在槽位纵轴上支持的对齐方式 */
export type PairedFlowAlignment = Extract<LayoutAlignment, 'start' | 'center' | 'end'>;

/** 成对内容流布局求解器的配置选项 */
export type PairedFlowOptions = Readonly<{
  /** 成对内容流的水平或垂直主排布方向 */
  direction: PairedFlowDirection;
  /** 主轴空间不足时是否允许换行或换列 */
  wrap: PairedFlowWrap;
  /** 相邻行与相邻列之间的物理间距 */
  gap: Readonly<{
    /** 相邻两行之间的垂直物理间距 */
    row: number;
    /** 相邻两列之间的水平物理间距 */
    column: number;
  }>;
  /** 同一项中主内容与次内容之间的水平间距 */
  pairGap: number;
  /**
   * 主内容在当前项高度内的垂直对齐方式
   * @default LayoutAlignment.Start
   */
  primaryAlignment?: PairedFlowAlignment;
  /** 次内容在参照高度内的垂直对齐方式 */
  secondaryAlignment: PairedFlowAlignment;
  /**
   * 次内容垂直对齐时采用的参照高度，可选以主内容高度或完整内容对高度为基准
   * @default 'primary'
   */
  secondaryAlignmentBasis?: 'primary' | 'pair';
  /** 允许换行或换列时用于判断折行的有限主轴可用尺寸 */
  availableMainSize?: number;
  /**
   * 最终布局规划整体边界起点所在的局部坐标原点
   * @default { x: 0, y: 0 }
   */
  origin?: Readonly<{
    /** 最终结构原点的水平坐标 */
    x: number;
    /** 最终结构原点的垂直坐标 */
    y: number;
  }>;
}>;

/** 成对内容流中单条物理行或物理列的尺寸轮廓与成员索引 */
export type PairedFlowLine = Readonly<{
  /** 当前行或当前列包含的输入项索引，保持输入顺序 */
  itemIndexes: ReadonlyArray<number>;
  /** 当前行或当前列的最小主轴尺寸 */
  minimumMainSize: number;
  /** 当前行或当前列的自然主轴尺寸 */
  naturalMainSize: number;
  /** 当前行或当前列的最小交叉轴尺寸 */
  minimumCrossSize: number;
  /** 当前行或当前列的自然交叉轴尺寸 */
  naturalCrossSize: number;
  /** 垂直排布时当前列所有项共享的主内容轨道宽度；水平排布时为 `0` */
  primaryTrackSize: number;
}>;

/** 单个成对内容项求解后得到的主内容与次内容槽位矩形 */
export type PairedFlowSlot = Readonly<{
  /** 对应作者数组的零基索引 */
  sourceIndex: number;
  /** 主内容的最终结构槽位 */
  primary: LayoutRect;
  /** 次内容的最终结构槽位，无次内容时为 `null` */
  secondary: LayoutRect | null;
}>;

/** 成对内容流求解得到的纯几何布局规划，包含整体边界、各行或各列轮廓与全部主次槽位 */
export type PairedFlowPlan = Readonly<{
  /** 所有内容槽位的整体结构边界 */
  bounds: LayoutRect;
  /** 按排布顺序排列的各物理行或物理列尺寸轮廓 */
  lines: ReadonlyArray<PairedFlowLine>;
  /** 与输入顺序一致的各内容项主次槽位及来源索引 */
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
