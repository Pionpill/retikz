import type {
  DataRecord,
  IRDataModel,
  IRDataReference,
  IRDataTransform,
  IRDataTransformDeclaration,
} from '@retikz/data';
import type { JsonObject } from '@retikz/foundation';
import type {
  IRPlot,
  IRPlotCoordinateOperation,
  IRPlotGuide,
  IRPlotMark,
  IRPlotScaleOperation,
  PolarInterpolation,
} from '@retikz/plot';

import type { InputPlotGuide } from './input';
import type { InputPlotFacet, InputPlotMark } from './input';
import type { InputPlotScale } from './input-scales';

/** Plot 坐标系编写输入：字符串简写、内置对象配置或自定义坐标配置 */
export type InputPlotCoordinate =
  | 'polar2D'
  | 'cartesian1D'
  | 'polar1D'
  | {
      /** 2D 极坐标 */
      type: 'polar2D';
      /**
       * 环图内半径占外半径比例，`0` 表示实心饼图
       * @default 0
       */
      innerRadius?: number;
      /**
       * 角向起始角，单位为度
       * @default 0
       */
      startAngle?: number;
      /**
       * 角向终止角，单位为度
       * @default 360
       */
      endAngle?: number;
      /** 固定半径边界与插值敏感图元的连接空间；省略时按角向比例尺连续性推断 */
      interpolation?: PolarInterpolation;
    }
  | {
      /** 1D 笛卡尔直线 */
      type: 'cartesian1D';
      /**
       * 轴向，`horizontal` 沿 x，`vertical` 沿 y
       * @default 'horizontal'
       */
      orientation?: 'horizontal' | 'vertical';
    }
  | {
      /** 1D 极坐标圆周 */
      type: 'polar1D';
      /**
       * 圆周半径占可用半径比例
       * @default 1
       */
      radius?: number;
      /**
       * 角向起始角，单位为度
       * @default 0
       */
      startAngle?: number;
      /**
       * 角向终止角，单位为度
       * @default 360
       */
      endAngle?: number;
    }
  | ({
      /** 匹配坐标系定义的注册类型 */
      type: string;
    } & JsonObject)
  | { type: 'cartesian2D' };

/** 2D 极坐标入口配置 */
export type InputPlotPolar2DCoordinate = Extract<InputPlotCoordinate, { type: 'polar2D' }>;

/** 单个图元变换简写的装配上下文 */
export type MarkTransformShortcutContext = {
  /** 当前图元 */
  mark: IRPlotMark;
  /** 当前图元索引 */
  markIndex: number;
  /** Plot 内全部图元列表 */
  marks: ReadonlyArray<IRPlotMark>;
};

/** 将特定图元形态转换为根级数据变换的简写扩展定义 */
export type MarkTransformShortcutDefinition = {
  /** 匹配的图元类型 */
  markType: string;
  /** 根据当前图元上下文构造根级数据变换 */
  build: (context: MarkTransformShortcutContext) => Array<IRDataTransform> | undefined;
};

/** Plot 根级装配选项，涵盖坐标系、数据模型、变换与主题覆盖 */
export type PlotBuildOptions = {
  /** 作为整张图外部锚点句柄的 `IRPlot` 标识 */
  id?: string;
  /** 组合场景下当前 Plot 自描述的固有宽度 */
  width?: number;
  /** 组合场景下当前 Plot 自描述的固有高度 */
  height?: number;
  /**
   * 坐标系选择
   * @default 'cartesian2D'
   */
  coordinate?: InputPlotCoordinate;
  /** Plot 组合布局 */
  composition?: IRPlot['composition'];
  /** 数据字段模型；声明后写入 `data.model`，并使未显式声明的位置比例尺按字段类型派生 */
  model?: IRDataModel;
  /** 直传的根级数据变换，装配在子声明收集结果与自动图元简写之前 */
  transforms?: Array<IRDataTransformDeclaration>;
  /** 宿主拥有的全部数据变换的稀疏执行默认值 */
  dataExecution?: IRPlot['dataExecution'];
  /** 将图元形态转换为根级数据变换的作者侧简写 */
  markTransformShortcuts?: Array<MarkTransformShortcutDefinition>;
  /** Plot 级视觉默认值的稀疏覆盖 */
  defaultPlot?: IRPlot['defaultPlot'];
  /** 按坐标轴维度覆盖 Plot 视觉默认值的有序规则 */
  plotRules?: IRPlot['plotRules'];
  /**
   * 是否延后未显式声明的位置比例尺绑定，交由下沉阶段按实际字段类型派生
   * @default true
   */
  deferPositionScaleInference?: boolean;
};

/** Plot 组合布局的规范 IR 形态 */
export type PlotComposition = NonNullable<IRPlot['composition']>;

/** 声明节点在输入树中的结构化来源路径 */
export type PlotDeclarationPath = ReadonlyArray<string | number>;

/**
 * 带来源路径的显式 Plot 声明值
 * @template T 携带来源路径的具体声明值类型
 */
export type PlotDeclarationSource<T> = {
  /** 声明值 */
  value: T;
  /** 声明来源路径 */
  path: PlotDeclarationPath;
};

/** Plot 声明归一化的宿主上下文 */
export type PlotAuthoringContext = {
  /** 当前 Plot 数据引用 */
  data: IRDataReference;
  /** 可选数据模型 */
  model?: IRDataModel;
  /** 显式比例尺集合来源 */
  scales?: PlotDeclarationSource<ReadonlyArray<IRPlotScaleOperation>>;
  /** 显式坐标系来源 */
  coordinate?: PlotDeclarationSource<InputPlotCoordinate>;
  /** 显式组合布局来源 */
  composition?: PlotDeclarationSource<PlotComposition>;
  /** 显式引导元素集合来源 */
  guides?: PlotDeclarationSource<ReadonlyArray<IRPlotGuide>>;
  /** 显式图元集合来源 */
  marks?: PlotDeclarationSource<ReadonlyArray<IRPlotMark>>;
  /** 根级数据变换 */
  dataTransforms?: Array<IRDataTransformDeclaration>;
  /** 图元变换简写定义 */
  markTransformShortcuts?: Array<MarkTransformShortcutDefinition>;
  /** 归一化模式 */
  mode: 'plot-root' | 'chart-extension';
};

/** `normalizePlotDeclarations` 产出的可序列化 Plot 成员片段 */
export type PlotMemberFragment = {
  /** 根级数据变换 */
  transform?: Array<IRDataTransformDeclaration>;
  /** Plot 比例尺 */
  scales?: Array<IRPlotScaleOperation>;
  /** 单坐标系配置 */
  coordinate?: IRPlotCoordinateOperation;
  /** 组合布局配置 */
  composition?: PlotComposition;
  /** Plot 引导元素集合 */
  guides?: Array<IRPlotGuide>;
  /** Plot 图元集合 */
  marks?: Array<IRPlotMark>;
};

/** 运行时数据标签解析器映射表 */
export type LabelResolverByField = Record<string, (row: DataRecord) => string>;

/** 声明归一化产生的运行时附属对象 */
export type PlotAuthoringRuntime = {
  /** 按图元 ID 索引的运行时标签解析器 */
  resolveLabel?: LabelResolverByField;
};

/** 绑定 composition 作用域的 mark */
export type AxisBoundMark = Extract<InputPlotMark, IRPlotMark>;

/** 绘图组合的排列方式 */
export type Arrangement = NonNullable<PlotComposition['arrangements']>[number];

/** 轨道排列方式 */
export type SharedScaffold = Extract<Arrangement, { kind: 'tracks' }>;

/** 布局骨架中的轨道 */
export type ScaffoldTrack = SharedScaffold['tracks'][number];

/** normalization 中暂存的 facet */
type CollectedFacet = InputPlotFacet;

/** normalization 中暂存的 scaffold */
type CollectedScaffold = Omit<SharedScaffold, 'coordinate'> & {
  /** 布局骨架使用的坐标系 */
  coordinate?: SharedScaffold['coordinate'];
  /** 组合布局的间距 */
  spacing?: PlotComposition['spacing'];
  /** 组合布局的解析选项 */
  resolve?: PlotComposition['resolve'];
};

/** declaration normalization 的可变累加器 */
export type PlotDeclarationNormalizationState = {
  /** 已收集的 mark */
  marks: Array<AxisBoundMark>;
  /** 已收集的 guide */
  guides: Array<InputPlotGuide>;
  /** 已收集的 facet */
  facets: Array<CollectedFacet>;
  /** 已收集的 scaffold */
  scaffolds: Array<CollectedScaffold>;
  /** 显式变换 */
  transforms: Array<IRDataTransformDeclaration>;
  /** mark 简写自动装配的变换 */
  shortcutTransforms: Array<IRDataTransform>;
  /** 显式声明的位置比例尺 */
  scales: Array<InputPlotScale>;
  /** 仅运行时使用的标签解析器 */
  resolveLabels: LabelResolverByField;
  /** 是否使用颜色 */
  colored: boolean;
  /** 使用到的颜色字段 */
  colorFields: Array<string>;
  /** 是否存在 interval mark */
  hasBar: boolean;
  /** 是否存在二维 interval mark */
  hasRect: boolean;
  /** 是否存在横向 interval mark */
  hasHorizontalBar: boolean;
  /** 是否存在扇区 interval mark */
  hasSector: boolean;
  /** 是否存在闭合 path mark */
  hasClosedLine: boolean;
};

/** PlotFacet、PlotScaffold 与 PlotTrack 提供的声明作用域 */
export type PlotDeclarationScopeContext = {
  /** 分面的标识 */
  facetId?: string;
  /** 布局骨架的标识 */
  scaffoldId?: string;
  /** 轨道的标识 */
  trackId?: string;
};

/** 声明收集器可识别的声明种类 */
export type PlotDeclarationKind =
  | 'facet'
  | 'scaffold'
  | 'track'
  | 'path-mark'
  | 'point-mark'
  | 'interval-mark'
  | 'axis'
  | 'legend'
  | 'scale'
  | 'transform'
  | 'unsupported';

/** 收集器保存的单个可序列化 Plot 声明 */
export type PlotAuthoringDeclaration = {
  /** 稳定声明种类 */
  kind: PlotDeclarationKind;
  /** 已剥离嵌套子节点与运行时函数的纯属性对象 */
  props: JsonObject;
  /** 声明在原始组件树中的结构化路径 */
  path: PlotDeclarationPath;
  /** 由外层分面、布局骨架或轨道提供的声明上下文 */
  context?: PlotDeclarationScopeContext;
};

/** 收集器保存的有序 Plot 声明列表 */
export type PlotAuthoringDeclarations = Array<PlotAuthoringDeclaration>;

/** 从声明属性中分离出的运行时数据源 */
export type PlotAuthoringRuntimeSource = {
  /** 运行时数据源种类 */
  kind: 'resolve-label';
  /** 原始回调属性在输入树中的路径 */
  path: PlotDeclarationPath;
  /** 回调绑定的图元 ID */
  markId?: string;
  /** 仅在运行时使用的标签解析函数 */
  resolveLabel: (row: DataRecord) => string;
};

/** 声明收集器的完整输出 */
export type PlotDeclarationCollection = {
  /** 可 JSON 序列化的声明集合 */
  declarations: PlotAuthoringDeclarations;
  /** 与声明分离的运行时数据源 */
  runtimeSources: Array<PlotAuthoringRuntimeSource>;
};
