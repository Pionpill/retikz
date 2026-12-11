import type { GraphDefinitionOptions } from '@retikz/graph';
import type { BoundsRect, Position } from '@retikz/math';

import type { DiagramDefinitionOptions } from '../_diagram';
import type { IRBranch } from './schema';

/** 传递给 Branch 布局的单个节点测量结果 */
export type InputBranchLayoutNode = Readonly<{
  /** 节点的唯一标识 */
  id: string;
  /** 节点位于原点时标记本体的占位矩形 */
  markerBounds: Readonly<BoundsRect>;
  /** 节点位于原点时包含外部标签在内的完整可见包络 */
  visualBounds: Readonly<BoundsRect>;
}>;

/** Branch 同步布局回调的完整输入；节点已按稳定拓扑序排列，分支保持原始声明顺序 */
export type InputBranchLayout = Readonly<{
  /** 已补全默认值的布局方向与间距参数 */
  layout: Readonly<{
    /** 分支沿时间或流程推进的主方向 */
    direction: 'right' | 'left' | 'down' | 'up';
    /** 同一泳道中相邻节点在主方向上的最小净间距，单位为用户单位 */
    nodeGap: number;
    /** 不同泳道节点在交叉轴上的最小净间距，单位为用户单位 */
    laneGap: number;
  }>;
  /** 去重后的共享节点测量列表 */
  nodes: ReadonlyArray<InputBranchLayoutNode>;
  /** 有序分支路径列表，相邻节点引用即构成一条有向连接段 */
  branches: ReadonlyArray<Pick<IRBranch, 'id' | 'nodes'>>;
  /** 可选的主分支标识，其全部节点须落在同一泳道 */
  mainBranch?: string;
}>;

/** 单个分支节点在绘图局部坐标系中的布局结果 */
export type BranchLayoutNodeOutput = Readonly<{
  /** 对应的节点标识 */
  id: string;
  /** 节点在绘图局部坐标系中的中心坐标 */
  position: Readonly<Position>;
  /** 分配给该节点的非负泳道索引（从 `0` 开始） */
  lane: number;
}>;

/** 单个有向相邻连接段的参考路由结果 */
export type BranchLayoutSegmentOutput = Readonly<{
  /** 起点节点标识 */
  source: string;
  /** 终点节点标识 */
  target: string;
  /** 起止点分别对齐两端节点中心的参考折线点列（至少包含两个点） */
  points: ReadonlyArray<Readonly<Position>>;
  /** 转角圆角半径，单位为用户单位 */
  cornerRadius: number;
}>;

/** Branch 同步布局回调的完整输出（节点几何边界裁剪与圆角绘制由 Core 负责） */
export type BranchLayoutOutput = Readonly<{
  /** 所有输入节点各自唯一的布局位置与泳道结果 */
  nodes: ReadonlyArray<BranchLayoutNodeOutput>;
  /** 所有有向相邻连接段各自唯一的参考路由结果 */
  segments: ReadonlyArray<BranchLayoutSegmentOutput>;
}>;

/** 内置与自定义 Branch 布局共享的同步布局定义契约 */
export type BranchLayoutDefinition = Readonly<{
  /** 全局唯一的布局注册名称 */
  name: string;
  /** 面向开发者与工具的布局用途说明 */
  description: string;
  /** 根据已测量节点与有序分支同步计算节点位置、泳道和连接段路由 */
  layout: (input: InputBranchLayout) => BranchLayoutOutput;
}>;

/** Branch 图编译装配所需的扩展配置（包含 Diagram 与 Graph 扩展选项） */
export type BranchDiagramDefinitionOptions = DiagramDefinitionOptions &
  GraphDefinitionOptions &
  Readonly<{
    /**
     * 额外注册的命名 Branch 布局定义；同名冲突时抛出错误
     * @default []
     */
    branchLayouts?: ReadonlyArray<BranchLayoutDefinition>;
    /**
     * 默认采用的 Branch 布局名称
     * @default 'lanes'
     */
    defaultBranchLayout?: string;
  }>;

/**
 * 声明一条可供 `BranchDiagramDefinitionOptions.branchLayouts` 注册的 Branch 布局定义
 *
 * @param definition Branch 布局定义
 * @returns 原样返回传入的定义对象，用于提供类型推断与约束检查
 */
export const defineBranchLayout = (definition: BranchLayoutDefinition): BranchLayoutDefinition => definition;
