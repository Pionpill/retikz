import type { IRAnchorRef, IRPathLabel, IRTarget, Side } from '@retikz/core';
import type { RelationDirection } from '@retikz/graph';
import type { BoundsInsets, BoundsRect, Position } from '@retikz/math';

import type { IRFlowLayout, FlowEndpointTarget } from '../../schemas';
import type { FlowDirection, FlowLayoutAlignment, FlowPlacementKind, FlowRoutingKind } from '../../shared';

/** 已补全默认值的固定排列容器配置；`grid` 按物理行列索引定位，沿用其所属作用域的流程主方向 */
export type CanonicalFlowPlacement =
  | Readonly<{
      /** 线性一维排列标识 */
      kind: 'linear';
      /** 直接子项的排列方向 */
      direction: FlowDirection;
      /** 相邻直接子项的间距，单位为用户单位 */
      gap: number;
      /** 直接子项在交叉轴上的对齐方式 */
      align: FlowLayoutAlignment;
      /** 仅在计算容器对外结构边界时忽略的直接子项 `id` 列表，这些子项仍照常定位与绘制 */
      excludeFromBounds?: ReadonlyArray<string>;
    }>
  | Readonly<{
      /** 物理网格二维排列标识 */
      kind: 'grid';
      /** 已补全默认值的行与列最小间距，单位为用户单位 */
      gap: Readonly<{
        /** 相邻物理行之间的最小净间距 */
        row: number;
        /** 相邻物理列之间的最小净间距 */
        column: number;
      }>;
      /** 是否依据关系标签的测量尺寸扩大对应网格轨道间距 */
      reserveLabelSpace: boolean;
      /** 每个直接子项对应的物理行列位置映射或矩阵 */
      placements: Extract<IRFlowLayout, { kind: 'grid' }>['placements'];
      /** 仅在计算容器对外结构边界时忽略的直接子项 `id` 列表，这些子项仍照常定位与绘制 */
      excludeFromBounds?: ReadonlyArray<string>;
    }>;

/** 贝塞尔路由输入：省略控制点时由布局自动求解，显式提供控制点时按固定几何使用 */
export type FlowBezierRouting =
  | Readonly<{
      /** 二次贝塞尔路由标识 */
      kind: 'curve';
      /** Flow 根坐标系下的二次控制点；省略时由布局自动求解 */
      control?: Readonly<Position>;
    }>
  | Readonly<{
      /** 自动求解的三次贝塞尔路由标识 */
      kind: 'cubic';
      /** 自动求解模式下须与 `control2` 一同省略 */
      control1?: never;
      /** 自动求解模式下须与 `control1` 一同省略 */
      control2?: never;
    }>
  | Readonly<{
      /** 显式控制点的三次贝塞尔路由标识 */
      kind: 'cubic';
      /** Flow 根坐标系下的起点切线控制点，布局须原样保留 */
      control1: Readonly<Position>;
      /** Flow 根坐标系下的终点切线控制点，布局须原样保留 */
      control2: Readonly<Position>;
    }>;

/** 布局输出中已确定的数值贝塞尔参考路线 */
export type FlowBezierRoute = Readonly<{
  /** 从起点到终点排列的端点中心参考坐标 */
  points: readonly [Readonly<Position>, Readonly<Position>];
}> &
  (
    | Readonly<{
        /** 二次贝塞尔参考路线标识 */
        kind: 'curve';
        /** Flow 根坐标系下已确定的二次控制点 */
        control: Readonly<Position>;
      }>
    | Readonly<{
        /** 三次贝塞尔参考路线标识 */
        kind: 'cubic';
        /** Flow 根坐标系下已确定的起点切线控制点 */
        control1: Readonly<Position>;
        /** Flow 根坐标系下已确定的终点切线控制点 */
        control2: Readonly<Position>;
      }>
  );

/** 布局定义支持的单个路由种类及其可消费的输入模式 */
export type FlowRoutingCapability =
  | Readonly<{
      /** 支持常规路由策略（直线、正交、折角、弯曲或穿点样条） */
      kind: Exclude<FlowRoutingKind, 'curve' | 'cubic'>;
    }>
  | Readonly<{
      /** 支持的贝塞尔路由种类 */
      kind: 'curve' | 'cubic';
      /** 支持的求解模式（自动或显式控制点），须非空且无重复 */
      modes: ReadonlyArray<'auto' | 'explicit'>;
    }>;

/** 已补全 `tension` 默认值的显式穿点样条路由输入 */
export type FlowSmoothRouting = Readonly<{
  /** 穿点样条路由标识 */
  kind: 'smooth';
  /** 按顺序经过的中间 Core 目标点列表（关系终点会自动追加至末尾） */
  points: ReadonlyArray<IRTarget>;
  /** 样条控制臂张力倍率（正数），省略时已由 Core 默认值补全 */
  tension: number;
}>;

/** 传递给 Flow 布局回调的有效路由输入 */
export type FlowLayoutRouting =
  | FlowSmoothRouting
  | FlowBezierRouting
  | Readonly<{
      /** 直线路由标识 */
      kind: 'straight';
    }>
  | Readonly<{
      /** 单折角折线路由标识（先水平后垂直或先垂直后水平） */
      kind: '-|' | '|-';
      /** 折线转角的圆角半径，单位为用户单位 */
      cornerRadius: number;
    }>
  | Readonly<{
      /** 多段正交折线路由标识 */
      kind: 'orthogonal';
      /** 折线转角的圆角半径，单位为用户单位 */
      cornerRadius: number;
      /** 显式或继承的转折位置比例；省略时由布局自动搜索 */
      turnPosition?: 0.25 | 0.5 | 0.75;
    }>
  | Readonly<{
      /** 对称弯曲路由标识 */
      kind: 'bend';
      /** 相对起止方向的弯曲侧；省略时由布局比较左右候选 */
      bendDirection?: 'left' | 'right';
      /** 弯曲角度（单位为度）；省略时依次比较 `30`、`45`、`60` 度，显式或继承值须原样保留 */
      bendAngle?: number;
    }>
  | Readonly<{
      /** 显式切线角弯曲路由标识 */
      kind: 'bend';
      /** 起点出发切线角，单位为度 */
      outAngle: number;
      /** 终点接入切线角，单位为度 */
      inAngle: number;
      /** 控制曲线弯曲松紧程度的控制臂倍率 */
      looseness: number;
    }>;

/** 提供给布局阶段用于计算标签预留位置的几何配置片段 */
export type FlowLayoutLabelPlacement = Readonly<Omit<IRPathLabel, 'text' | 'textColor' | 'font' | 'opacity'>>;

/** 布局输出中已确定的 `bend` 参考几何路线 */
export type FlowBendRoute = Readonly<{
  /** 弯曲参考路线标识 */
  kind: 'bend';
  /** 从起点到终点排列的根坐标系参考端点 */
  points: readonly [Readonly<Position>, Readonly<Position>];
}> &
  (
    | Readonly<{
        /** 相对起止方向的弯曲侧 */
        bendDirection: 'left' | 'right';
        /** 弯曲角度，单位为度 */
        bendAngle: number;
      }>
    | Readonly<{
        /** 起点出发切线角，单位为度 */
        outAngle: number;
        /** 终点接入切线角，单位为度 */
        inAngle: number;
        /** 控制曲线弯曲松紧程度的控制臂倍率 */
        looseness: number;
      }>
  );

/** 布局输出中已解析的穿点样条参考点列 */
export type FlowSmoothRoute = Readonly<{
  /** 穿点样条参考路线标识 */
  kind: 'smooth';
  /** 包含起止端点与有序中间点的完整根坐标系点列 */
  points: ReadonlyArray<Readonly<Position>>;
  /** 生效的样条张力倍率 */
  tension: number;
}>;

/** 布局输出中单条关系的参考路由（端点边界裁剪与箭头缩短由 Core 在渲染前执行） */
export type FlowLayoutRoute =
  | FlowSmoothRoute
  | Readonly<{
      /** 直线参考路线标识 */
      kind: 'straight';
      /** 按起点到终点排列的根坐标系参考点列 */
      points: ReadonlyArray<Readonly<Position>>;
    }>
  | Readonly<{
      /** 单折角参考路线标识 */
      kind: '-|' | '|-';
      /** 按起点到终点排列的根坐标系参考点列 */
      points: ReadonlyArray<Readonly<Position>>;
      /** 折线转角圆角半径，单位为用户单位 */
      cornerRadius: number;
    }>
  | Readonly<{
      /** 多段正交参考路线标识 */
      kind: 'orthogonal';
      /** 按起点到终点排列的根坐标系参考点列 */
      points: ReadonlyArray<Readonly<Position>>;
      /** 折线转角圆角半径，单位为用户单位 */
      cornerRadius: number;
      /** 生效的显式转折比例；自动搜索产生时不填写 */
      turnPosition?: 0.25 | 0.5 | 0.75;
    }>
  | FlowBendRoute
  | FlowBezierRoute;

/** 单个 Flow 布局作用域已补全默认值的有效配置 */
export type CanonicalFlowLayoutOptions = Readonly<{
  /** 当前作用域的流程主方向 */
  direction: FlowDirection;
  /** 同层相邻元素之间的最小间距，单位为用户单位 */
  nodeGap: number;
  /** 相邻层级之间的最小间距，单位为用户单位 */
  rankGap: number;
  /** 已补全圆角与张力等参数的有效关系路由 */
  routing: FlowLayoutRouting;
}>;

/** Flow 布局定义提供的兜底默认值，在输入与祖先作用域均未指定时生效 */
export type FlowLayoutDefaults = Readonly<{
  /** 默认流程主方向 */
  direction: FlowDirection;
  /** 默认同层最小间距，单位为用户单位 */
  nodeGap: number;
  /** 默认相邻层最小间距，单位为用户单位 */
  rankGap: number;
  /** 固定排列容器未指定间距时使用的物理轴默认间距 */
  placementGap: Readonly<{
    /** 左右线性排列与网格列间距，单位为用户单位 */
    horizontal: number;
    /** 上下线性排列与网格行间距，单位为用户单位 */
    vertical: number;
  }>;
  /** 默认关系路由配置 */
  routing: Readonly<{
    /** 默认路由种类，须列在 `capabilities.routing` 中 */
    kind: Exclude<FlowRoutingKind, 'curve' | 'cubic' | 'smooth'>;
    /** 轴对齐路由的默认圆角半径；当布局支持任一轴对齐路由时必填 */
    orthogonalCornerRadius?: number;
  }>;
}>;

/** 布局测量与计算使用的矩形尺寸（宽、高） */
export type FlowLayoutSize = Readonly<Pick<BoundsRect, 'width' | 'height'>>;

/** 传递给布局回调的单个已测量实体输入 */
export type InputFlowLayoutLeaf = Readonly<{
  /** 实体叶节点判别标识 */
  kind: 'leaf';
  /** 实体的唯一标识，与输出 `bounds` 一一对应 */
  id: string;
  /** 在最近 Flow 作用域内的可选层级约束；省略时由布局自动分层 */
  rank?: number;
  /** 测量得到的可见尺寸，布局结果须保持该尺寸 */
  size: FlowLayoutSize;
  /** 实体四周用于避让的外边距，单位为用户单位 */
  margin: Readonly<BoundsInsets>;
}>;

/** 传递给布局回调的递归可见分组输入 */
export type InputFlowLayoutGroup = Readonly<{
  /** 可见分组判别标识 */
  kind: 'group';
  /** 由外层容器高度对齐策略分配给分组外框的目标物理高度 */
  allocatedHeight?: number;
  /** 由外层容器宽度对齐策略分配给分组外框的目标物理宽度 */
  allocatedWidth?: number;
  /** 分组的唯一标识，与输出 `bounds` 一一对应 */
  id: string;
  /** 在最近 Flow 作用域内的可选层级约束；省略时由布局自动分层 */
  rank?: number;
  /** 外框（含内边距与标题区）所需的最小尺寸，输出边界须大于等于此尺寸 */
  minimumSize: FlowLayoutSize;
  /** 外框边界到正文内容区域四边的内缩量 */
  contentInsets: Readonly<BoundsInsets>;
  /** 当前分组内已补全的方向、间距与路由配置 */
  layout: CanonicalFlowLayoutOptions;
  /** 按声明顺序排列的直接子项树 */
  elements: ReadonlyArray<InputFlowLayoutElement>;
}>;

/** 传递给布局回调的递归不可见排列容器输入 */
export type InputFlowLayoutContainer = Readonly<{
  /** 不可见排列容器判别标识 */
  kind: 'layout';
  /** 由外层容器宽度对齐策略分配给该容器的目标物理宽度 */
  allocatedWidth?: number;
  /** 布局容器的唯一标识，与输出 `bounds` 一一对应 */
  id: string;
  /** 在父 Flow 作用域内的可选层级约束；省略时由布局自动分层 */
  rank?: number;
  /** 当前容器内已补全的方向、间距与路由配置 */
  layout: CanonicalFlowLayoutOptions;
  /** 已补全默认值的线性或网格固定排列配置 */
  placement: CanonicalFlowPlacement;
  /** 按声明顺序排列的直接子项树 */
  elements: ReadonlyArray<InputFlowLayoutElement>;
}>;

/** 布局输入树中的节点联合（实体、可见分组或不可见排列容器） */
export type InputFlowLayoutElement = InputFlowLayoutLeaf | InputFlowLayoutGroup | InputFlowLayoutContainer;

/** 执行固定排列时单个直接子项的尺寸与外边距输入 */
export type InputFlowLayoutPlacementElement = Readonly<{
  /** 直接子项的唯一标识 */
  id: string;
  /** 直接子项已确定的可见尺寸 */
  size: FlowLayoutSize;
  /** 直接子项四周用于避让的外边距 */
  margin: Readonly<BoundsInsets>;
}>;

/** 调用 `context.placeLayout` 执行固定排列时的完整输入 */
export type InputFlowLayoutPlacement = Readonly<{
  /** 待排列容器的标识与完整固定排列配置 */
  layout: CanonicalFlowPlacement &
    Readonly<{
      /** 待排列容器的唯一标识 */
      id: string;
    }>;
  /** 容器全部直接子项的测量尺寸与外边距 */
  elements: ReadonlyArray<InputFlowLayoutPlacementElement>;
}>;

/** 单个 Flow 元素在 Flow 根坐标系中的布局边界输出 */
export type FlowLayoutElementOutput = Readonly<{
  /** 对应输入的元素标识；每个输入实体、分组与布局容器均须返回一次 */
  id: string;
  /** 元素在 Flow 根坐标系中的位置与尺寸，单位为用户单位 */
  bounds: Readonly<BoundsRect>;
}>;

/** `context.placeLayout` 返回的固定排列容器边界与直接子项位置 */
export type FlowLayoutPlacementOutput = Readonly<{
  /** 容器对外贡献的结构边界；配置 `excludeFromBounds` 时原点固定为零，被排除子项可超出该范围 */
  bounds: Readonly<BoundsRect>;
  /** 各直接子项在容器局部坐标系中的位置与尺寸 */
  elements: ReadonlyArray<FlowLayoutElementOutput>;
}>;

/** 端点查询对应的原始关系索引与端点角色 */
export type FlowEndpointOrigin = Readonly<{
  /** 关系在输入 `relations` 数组中的从零索引 */
  relationIndex: number;
  /** 查询对应的端点侧（起点或终点） */
  end: 'source' | 'target';
}>;

/** 通过真实 Graph 几何解析穿点样条经过点的查询参数 */
export type FlowRoutePointsQuery = Readonly<{
  /** 全部元素在 Flow 根坐标系中的最终矩形列表 */
  elements: ReadonlyArray<FlowLayoutElementOutput>;
  /** 关系起点目标 */
  source: FlowEndpointTarget;
  /** 关系终点目标 */
  target: FlowEndpointTarget;
  /** 按顺序排列的中间目标点列表 */
  points: ReadonlyArray<IRTarget>;
}>;

/** 布局回调执行期间由编排层提供的同步几何与固定排列辅助上下文 */
export type FlowLayoutExecutionContext = Readonly<{
  /**
   * 依据真实 Core 节点几何查询关系端点在 Flow 根坐标系中的落点坐标
   *
   * @param query 端点目标、当前元素布局结果及可选关系来源索引
   * @returns 端点在 Flow 根坐标系中的坐标
   */
  resolveEndpoint: (
    query: Readonly<{
      /** 待查询的关系端点目标 */
      target: FlowEndpointTarget;
      /** 全部元素的当前根坐标系矩形列表 */
      elements: ReadonlyArray<FlowLayoutElementOutput>;
      /** 可选的来源关系索引与端点侧，用于精准报错定位 */
      origin?: FlowEndpointOrigin;
    }>,
  ) => Readonly<Position>;
  /**
   * 依据真实 Graph 几何解析穿点样条的全部参考点坐标
   *
   * @param query 包含元素位置、起止端点与中间目标的查询参数
   * @returns 包含起点、全部中间点与终点的根坐标系坐标序列
   */
  resolveRoutePoints: (query: FlowRoutePointsQuery) => ReadonlyArray<Readonly<Position>>;
  /**
   * 对单个固定排列容器执行内置线性或网格排版
   *
   * @param input 容器配置及直接子项测量尺寸
   * @returns 容器局部坐标系下的整体边界与各直接子项矩形
   */
  placeLayout: (input: InputFlowLayoutPlacement) => FlowLayoutPlacementOutput;
}>;

/** 已补全默认值的关系端点布局约束 */
export type FlowLayoutEndpoint = Readonly<{
  /** 目标实体或分组标识 */
  id: string;
  /** 同侧落点策略（允许重合或自动均分分离） */
  overlap: 'allow' | 'separate';
  /** 约束端点落在目标元素的指定侧边 */
  side?: Side;
  /** 固定的 Core 精确锚点 */
  anchor?: IRAnchorRef;
}>;

/** 传递给布局回调的单条关系输入 */
export type InputFlowLayoutRelation = Readonly<{
  /** 起点实体或分组的连接约束 */
  source: FlowLayoutEndpoint;
  /** 终点实体或分组的连接约束 */
  target: FlowLayoutEndpoint;
  /** 已解析的语义箭头方向 */
  direction: RelationDirection;
  /** 已补全参数的有效路由配置 */
  routing: FlowLayoutRouting;
  /** 测量得到的关系标签尺寸；无标签时省略 */
  labelSize?: FlowLayoutSize;
  /** 完整标签对象的几何定位配置；紧凑文本标签省略此项 */
  labelPlacement?: FlowLayoutLabelPlacement;
}>;

/** 单次同步 Flow 布局回调接收的完整输入 */
export type InputFlowLayoutComputation = Readonly<{
  /** 根作用域已补全的方向、间距与路由配置 */
  layout: CanonicalFlowLayoutOptions;
  /** 已完成包含关系解析与尺寸测量的元素树 */
  elements: ReadonlyArray<InputFlowLayoutElement>;
  /** 按输入顺序排列的根级关系列表，输出须保持相同顺序 */
  relations: ReadonlyArray<InputFlowLayoutRelation>;
}>;

/** 单条关系在 Flow 根坐标系中的布局输出 */
export type FlowLayoutRelationOutput = Readonly<{
  /** 已分配的起点目标 */
  source: FlowEndpointTarget;
  /** 已分配的终点目标 */
  target: FlowEndpointTarget;
  /** Flow 根坐标系下的已确定参考路由 */
  route: FlowLayoutRoute;
  /** 关系标签在 Flow 根坐标系中的预留矩形（倾斜标签按旋转后包围盒计）；有标签时必填，无标签时省略 */
  labelBounds?: Readonly<BoundsRect>;
}>;

/** 单次同步 Flow 布局回调返回的完整几何输出 */
export type FlowLayoutOutput = Readonly<{
  /** 所有输入元素的扁平矩形列表，通过 `id` 与元素树一一对应 */
  elements: ReadonlyArray<FlowLayoutElementOutput>;
  /** 与输入关系按索引逐一对应的路由与标签预留结果 */
  relations: ReadonlyArray<FlowLayoutRelationOutput>;
}>;

/** Flow 布局定义声明的能力矩阵，编排层在执行布局前据此校验输入兼容性 */
export type FlowLayoutCapabilities = Readonly<{
  /** 支持的固定排列方式列表，须非空且无重复 */
  placementKinds: ReadonlyArray<FlowPlacementKind>;
  /** 是否支持包含嵌套分组或布局容器的复合作用域 */
  compoundScopes: boolean;
  /** 是否允许分组作为关系端点；启用时须同时启用 `compoundScopes` */
  groupEndpoints: boolean;
  /** 是否支持跨作用域连接的关系；启用时须同时启用 `compoundScopes` */
  crossScopeRelations: boolean;
  /** 是否支持包含有向环的关系图 */
  cycles: boolean;
  /** 是否支持起点与终点相同的自环关系 */
  selfLoops: boolean;
  /** 是否支持端点选侧、固定锚点与同侧自动分离 */
  endpointPlacement: boolean;
  /** 是否支持相同起止元素间的多条平行关系 */
  parallelRelations: boolean;
  /** 是否支持关系标签的空间预留 */
  relationLabels: boolean;
  /** 支持的关系语义方向列表，须非空且无重复 */
  relationDirections: ReadonlyArray<RelationDirection>;
  /** 支持的关系路由种类与模式列表，须非空且无重复 */
  routing: ReadonlyArray<FlowRoutingCapability>;
}>;

/** 同步计算 Flow 元素边界、关系路由与标签预留区域的布局定义契约 */
export type FlowLayoutDefinition = Readonly<{
  /** 全局唯一的非空布局注册名称，供 `defaultFlowLayout` 选择 */
  name: string;
  /** 面向开发者与工具的非空布局用途说明 */
  description: string;
  /** 声明该布局支持的结构、方向与路由能力矩阵 */
  capabilities: FlowLayoutCapabilities;
  /** 输入与祖先作用域均未指定时采用的默认方向、间距与路由 */
  defaults: FlowLayoutDefaults;
  /**
   * 同步执行布局计算，为全部元素返回边界并按原序返回关系路由
   *
   * @description 输入树中每个固定排列容器均须调用一次 `context.placeLayout`
   * @param input 已测量的元素树、关系列表与根作用域配置
   * @param context 提供端点查询、穿点解析与固定排列计算的同步执行上下文
   * @returns 完整的元素与关系布局结果
   */
  layout: (input: InputFlowLayoutComputation, context: FlowLayoutExecutionContext) => FlowLayoutOutput;
}>;

/** 可 JSON 序列化的 Flow 布局目录条目，供外部工具与目录查询当前已注册布局 */
export type FlowLayoutCatalogEntry = Readonly<
  Pick<FlowLayoutDefinition, 'name' | 'description' | 'capabilities' | 'defaults'> & {
    /** 该条目是否为当前目录选中的默认布局 */
    isDefault: boolean;
  }
>;
