import type { TableBorderLine, TableBorderContribution, TableBorderSource } from '../../../contract/manifest';
import type { CompiledTableTrackLayout } from '../types';

/** 边框图消费的已解析边框候选 */
export type TableBorderCandidateResolution =
  | Readonly<{
      /** 显式隐藏边框判别值 */
      kind: 'none';
      /** 边框冲突决策采用的整数优先级 */
      priority: number;
      /** 当前边框候选对应的默认值来源 */
      defaults?: Readonly<{
        /** 用于诊断与溯源的默认值路径 */
        path: string;
      }>;
    }>
  | Readonly<{
      /** 线条边框判别值 */
      kind: 'line';
      /** 边框冲突决策采用的整数优先级 */
      priority: number;
      /** 已解析的完整边框线条样式 */
      line: TableBorderLine;
      /** 当前边框候选对应的默认值来源 */
      defaults?: Readonly<{
        /** 用于诊断与溯源的默认值路径 */
        path: string;
      }>;
    }>;

/** 边框图支持的单元格物理边名称 */
export type TableBorderSide = 'top' | 'right' | 'bottom' | 'left';

/** 边框图使用的表格局部坐标顶点 */
export type TableBorderVertex = Readonly<{
  /** 表格局部横坐标 */
  x: number;
  /** 表格局部纵坐标 */
  y: number;
}>;

/** 单个规范单元格的边框图输入 */
export type InputTableBorderCell = Readonly<{
  /** 可选的单元格语义标识 */
  cellId?: string;
  /** 单元格起始位置的规范行下标 */
  rowIndex: number;
  /** 单元格起始位置的规范列下标 */
  columnIndex: number;
  /** 连续覆盖的行数 */
  rowSpan: number;
  /** 连续覆盖的列数 */
  columnSpan: number;
  /** 可选的单元格四边已解析边框候选 */
  borders?: Readonly<Partial<Record<TableBorderSide, TableBorderCandidateResolution>>>;
}>;

/** 边框图使用的已解析表格默认边框候选 */
type InputTableBorderDefaults = Readonly<{
  /** 表格四条外边界的默认候选 */
  outer?: Readonly<Partial<Record<TableBorderSide, TableBorderCandidateResolution>>>;
  /** 相邻行边界的默认候选 */
  horizontal?: TableBorderCandidateResolution;
  /** 相邻列边界的默认候选 */
  vertical?: TableBorderCandidateResolution;
}>;

/** 边框图构建输入 */
export type InputTableBorderGraph = Readonly<{
  /** 规范化后的行轨道几何 */
  rows: ReadonlyArray<CompiledTableTrackLayout>;
  /** 规范化后的列轨道几何 */
  columns: ReadonlyArray<CompiledTableTrackLayout>;
  /** 规范化后互不重叠的单元格输入列表 */
  cells: ReadonlyArray<InputTableBorderCell>;
  /** 边框拓扑模式，合并共享边或逐单元格独立绘制 */
  mode: 'collapse' | 'separate';
  /** 已解析的表格级默认边框候选 */
  defaults: InputTableBorderDefaults;
}>;

/** 冲突解析前的单个原子边段 */
export type TableBorderAtom = Readonly<{
  /** 原子边段的规范键 */
  key: string;
  /** 原子边段的方向 */
  orientation: 'horizontal' | 'vertical';
  /** 表格局部坐标中的起点 */
  start: TableBorderVertex;
  /** 表格局部坐标中的终点 */
  end: TableBorderVertex;
  /** 至少包含一条候选贡献的列表 */
  contributors: ReadonlyArray<TableBorderContribution>;
}>;

/** 冲突解析完成后的原子边段 */
export type CompiledTableBorderAtom = Readonly<
  TableBorderAtom & {
    /** 边框冲突决策选中的胜出候选 */
    winner: TableBorderContribution;
    /** 该原子边段是否需要输出可见路径 */
    visible: boolean;
  }
>;

/** 供下沉阶段消费的合并后可见边框线段 */
export type TableBorderEdge = Readonly<{
  /** 合并后边段的规范键 */
  key: string;
  /** 边段的方向 */
  orientation: 'horizontal' | 'vertical';
  /** 表格局部坐标中的起点 */
  start: TableBorderVertex;
  /** 表格局部坐标中的终点 */
  end: TableBorderVertex;
  /** 最终输出的完整线条样式 */
  style: TableBorderLine;
  /** 按规范顺序保留的逐原子边段溯源记录 */
  atoms: ReadonlyArray<
    Readonly<{
      /** 原子边段的规范键 */
      key: string;
      /** 原子边段选中的胜出候选 */
      winner: TableBorderContribution;
      /** 按规范顺序排列的全部候选贡献 */
      contributors: ReadonlyArray<TableBorderContribution>;
    }>
  >;
}>;

/** 完整的表格边框图纯数据结果 */
export type TableBorderGraph = Readonly<{
  /** 全部参与解析的原子边段，含最终隐藏的边段 */
  atoms: ReadonlyArray<CompiledTableBorderAtom>;
  /** 按确定绘制顺序排列的可见合并边段 */
  edges: ReadonlyArray<TableBorderEdge>;
}>;

/**
 * 根据边框来源构造稳定的排序键
 *
 * @param source 单元格、外边界或内部网格边框来源
 * @returns 与单元格 `id` 无关的规范来源排序键
 */
export const tableBorderSourceOrderKey = (source: TableBorderSource): string => {
  if (source.kind === 'cell') return `cell:${source.row}:${source.column}:${source.side}`;
  if (source.scope === 'outer') return `default:outer:${source.side}`;
  return `default:${source.scope}:${source.boundaryIndex}`;
};
