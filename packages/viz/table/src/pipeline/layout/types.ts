import type { BoundsRect } from '@retikz/math';

import type {
  IRTableAutoTrackSize,
  IRTableBorders,
  IRTableFixedTrackSize,
  IRTableFractionTrackSize,
  IRTableTrackOverride,
} from '../../schemas';

/** 已补全默认弹性权重的弹性轨道尺寸 */
type CanonicalTableFractionTrackSize = Readonly<
  Omit<IRTableFractionTrackSize, 'weight'> & {
    /** 有限正弹性权重 */
    weight: number;
  }
>;

/** 已补全默认值的上下界约束轨道尺寸 */
type CanonicalTableMinmaxTrackSize = Readonly<{
  /** 上下界轨道判别值 */
  kind: 'minmax';
  /** 固定或内容自然下界 */
  min: IRTableFixedTrackSize | IRTableAutoTrackSize;
  /** 固定、内容自然或已补全权重的弹性上界 */
  max: IRTableFixedTrackSize | IRTableAutoTrackSize | CanonicalTableFractionTrackSize;
}>;

/** 供轨道数值求解器消费的规范轨道尺寸 */
export type CanonicalTableTrackSize =
  | IRTableFixedTrackSize
  | IRTableAutoTrackSize
  | CanonicalTableFractionTrackSize
  | CanonicalTableMinmaxTrackSize;

/** 单个规范轨道的外部尺寸贡献 */
export type TableTrackContribution = Readonly<{
  /** 规范轨道下标 */
  trackIndex: number;
  /** 有限非负外部尺寸贡献 */
  size: number;
}>;

/** 单轴表格轨道求解输入 */
export type InputTableTrackSizing = Readonly<{
  /** 与规范轨道同序的已解析轨道尺寸 */
  tracks: ReadonlyArray<CanonicalTableTrackSize>;
  /** 逐轨道数值尺寸贡献列表 */
  contributions: ReadonlyArray<TableTrackContribution>;
  /** 相邻轨道间的有限非负间距 */
  gap: number;
  /** 有限非负可用轴向空间；省略表示无外层尺寸约束 */
  availableSize?: number;
}>;

/** 已补全默认值的规范表格布局配置 */
export type CanonicalTableLayout = Readonly<{
  /** 默认列轨道尺寸 */
  columnSize: CanonicalTableTrackSize;
  /** 默认表体行轨道尺寸 */
  rowSize: CanonicalTableTrackSize;
  /** 默认列表头行轨道尺寸 */
  headerRowSize: CanonicalTableTrackSize;
  /** 按规范下标指定的列轨道覆盖 */
  columns: ReadonlyArray<IRTableTrackOverride>;
  /** 按规范下标指定的行轨道覆盖 */
  rows: ReadonlyArray<IRTableTrackOverride>;
  /** 相邻列间距 */
  columnGap: number;
  /** 相邻行间距 */
  rowGap: number;
  /** 可选表格边框拓扑模式与默认边框候选 */
  borders?: IRTableBorders;
}>;

/** 已求解的单个行或列轨道几何 */
export type CompiledTableTrackLayout = Readonly<{
  /** 可选的轨道语义标识 */
  id?: string;
  /** 规范声明下标 */
  index: number;
  /** 表格局部坐标轴上的起始偏移 */
  offset: number;
  /** 已求解的轨道尺寸 */
  size: number;
}>;

/** 单个单元格的完整布局几何 */
export type CompiledTableCellLayout = Readonly<{
  /** 可选的单元格语义标识 */
  cellId?: string;
  /** 表格局部坐标系中的单元格外框 */
  box: BoundsRect;
  /** 扣除四边内边距后的内容区边界 */
  contentBox: BoundsRect;
  /** 重放根节点局部坐标系下的原始分配边界 */
  sourceAllocationBounds: BoundsRect;
  /** 重放根节点局部坐标系下的原始视觉边界 */
  sourceVisualOverflowBounds: BoundsRect;
  /** 经缩放与对齐后的表格局部内容分配边界 */
  contentAllocationBounds: BoundsRect;
  /** 应用溢出策略后的表格局部可见边界 */
  visualOverflowBounds: BoundsRect;
}>;

/** 表格完整的轨道与单元格布局几何 */
export type CompiledTableLayout = Readonly<{
  /** 由全部轨道与间距构成的表格分配边界 */
  allocationBounds: BoundsRect;
  /** 全部可见单元格与边框在表格局部坐标系下的视觉并集 */
  visualOverflowBounds: BoundsRect;
  /** 与语义行同序的已求解行轨道列表 */
  rows: ReadonlyArray<CompiledTableTrackLayout>;
  /** 与语义列同序的已求解列轨道列表 */
  columns: ReadonlyArray<CompiledTableTrackLayout>;
  /** 与语义单元格同序的已求解单元格几何列表 */
  cells: ReadonlyArray<CompiledTableCellLayout>;
}>;
