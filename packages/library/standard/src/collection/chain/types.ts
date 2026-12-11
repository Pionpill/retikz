import type { MeasuredCell } from '../_cell';
import type { CanonicalChainItem, CanonicalChainConnection, CanonicalChainLayout } from './resolve';

/** 链式结构完成内容测量后的树形中间结果，保持原有串并联层次且尚未分配排布坐标 */
export type MeasuredChainItem =
  | {
      /** 节点判别字段，标识单个已测量单元格 */
      kind: 'cell';
      /** 供后续排布计算与最终渲染回放复用的单元格测量结果 */
      measured: MeasuredCell;
    }
  | (Omit<Extract<CanonicalChainItem, { kind: 'parallel' }>, 'branches'> & {
      /** 保留原有分支顺序与步骤顺序的已测量子树 */
      branches: Array<Array<MeasuredChainItem>>;
    });

/** 单元格在链主轴坐标系中的排布位置与占用尺寸，尚未根据向下方向做坐标轴互换 */
export type ChainCellPlacement = {
  /** 用于最终内容回放的单格测量结果 */
  measured: MeasuredCell;
  /** 单元格左上角沿链主轴方向的坐标 */
  x: number;
  /** 单元格左上角沿链交叉轴方向的坐标 */
  y: number;
  /** 单元格沿链主轴方向占用的尺寸 */
  width: number;
  /** 单元格沿链交叉轴方向占用的尺寸 */
  height: number;
};

/** 已确定起止单元格与自动通道折点比例的连接记录，具体几何路径在编译阶段交由核心路径节点生成 */
type ChainConnectionPlacement = {
  /** 起点所在的前置出口单元格 */
  from: ChainCellPlacement;
  /** 终点所在的后继入口单元格 */
  to: ChainCellPlacement;
  /** 该条连接生效的规范化路由与路径样式参数 */
  options: CanonicalChainConnection;
  /** 自动路由在分支汇合通道处的主轴折点比例；未提供时自动路由退化为直线连接 */
  autoFraction?: number;
};

/** 链式结构在主轴坐标系中的递归布局块，记录外框尺寸、对齐基线、内部元素与对外接入口 */
export type ChainBlock = {
  /** 布局块沿链主轴方向的总尺寸 */
  width: number;
  /** 布局块沿链交叉轴方向的总尺寸 */
  height: number;
  /** 布局块顶边到主轴对齐基线的交叉轴偏移量 */
  baseline: number;
  /** 块内所有已定位的单元格列表，入口、出口与连接端点均引用其中的同一对象实例 */
  cells: Array<ChainCellPlacement>;
  /** 块内所有相邻步骤及分支之间的连接记录，其端点引用 `cells` 中的单元格对象 */
  connections: Array<ChainConnectionPlacement>;
  /** 供前一块连接接入的入口单元格集合 */
  entries: Array<ChainCellPlacement>;
  /** 供后一块继续连出的出口单元格集合 */
  exits: Array<ChainCellPlacement>;
  /** 仅并行分支块携带的自身排布与连接配置，供相邻序列在分叉与汇合处优先采用 */
  parallel?: {
    /** 当前并行块已解析的分支排布参数 */
    layout: CanonicalChainLayout;
    /** 当前并行块已解析的连接线参数 */
    connection: CanonicalChainConnection;
  };
};
