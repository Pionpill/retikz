/** 单轴上枚举出的格点条目 */
export type LatticeValue = {
  /** 格点在当前轴坐标系中的数值位置 */
  value: number;
  /** 相对于格点对齐原点 `origin` 的整数序号；按需补入的区间端点不包含该字段 */
  index?: number;
};

/** 枚举单轴规则格点所需的区间与步长参数 */
export type LatticeOptions = {
  /** 枚举闭区间的下界 */
  min: number;
  /** 枚举闭区间的上界 */
  max: number;
  /** 相邻格点之间的正向间距 */
  spacing: number;
  /** 格点序列的对齐基准位置，所有规则格点均位于该基准的整数倍间距处 */
  origin: number;
  /** 为 `true` 时，若 `min` 或 `max` 未落在规则格点上，则额外补入对应边界位置 */
  includeBoundary: boolean;
};
