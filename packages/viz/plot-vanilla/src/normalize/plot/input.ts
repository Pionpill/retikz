import type {
  IRPlot,
  IRPlotCoordinateOperation,
  IRPlotFacetConfiguration,
  IRPlotGuide,
  IRPlotIntervalMark,
  IRPlotMark,
  IRPlotPathMark,
  IRPlotPointMark,
  IRPlotScaleOperation,
} from '@retikz/plot';

import type { InputPlotPathMark } from './input-marks';

type PlotComposition = NonNullable<IRPlot['composition']>;

type PlotArrangement = NonNullable<PlotComposition['arrangements']>[number];

type SharedScaffold = Extract<PlotArrangement, { kind: 'tracks' }>;

/** 支持按坐标轴分配 coordinate view 的内置 position mark */
type PlotAxisBindableMark = IRPlotPathMark | IRPlotPointMark | IRPlotIntervalMark;

/** mark 共享的 topology authoring binding */
type PlotTopologyBindings = {
  /** 绑定的 facet id */
  facetId?: string;
  /** 绑定的 scaffold track id */
  trackId?: string;
};

/** position mark 专属的 axis authoring binding */
type PlotAxisBindings = {
  /** 绑定的 x 轴 id */
  xAxisId?: string;
  /** 绑定的 y 轴 id */
  yAxisId?: string;
};

/** 为非 position mark 保留可诊断的 axis binding 禁用边界 */
type PlotForbiddenAxisBindings = {
  /** 非 position mark 不支持 x 轴 binding */
  xAxisId?: never;
  /** 非 position mark 不支持 y 轴 binding */
  yAxisId?: never;
};

/** Plot mark 的 framework-neutral authoring 输入 */
export type InputPlotMark =
  | (Exclude<PlotAxisBindableMark, IRPlotPathMark> & PlotTopologyBindings & PlotAxisBindings)
  | (InputPlotPathMark & { type: 'path' })
  | (Exclude<IRPlotMark, PlotAxisBindableMark> & PlotTopologyBindings & PlotForbiddenAxisBindings);

/** Plot guide 的 framework-neutral authoring 输入 */
export type InputPlotGuide = IRPlotGuide & {
  /** 绑定的 facet id */
  facetId?: string;
  /** 绑定的 scaffold id */
  scaffoldId?: string;
  /** 绑定的 scaffold track id */
  trackId?: string;
};

/** facet composition 的 plain authoring 输入 */
export type InputPlotFacet = Omit<IRPlotFacetConfiguration, 'row' | 'column'> & {
  /** 行方向分面字段或完整维度配置 */
  row?: string | NonNullable<IRPlotFacetConfiguration['row']>;
  /** 列方向分面字段或完整维度配置 */
  column?: string | NonNullable<IRPlotFacetConfiguration['column']>;
  /** 分面单元对应的 coordinate view id */
  view?: string;
  /** 每个生成 panel 使用的 coordinate */
  coordinate?: IRPlotCoordinateOperation;
  /** 生成 panel 的 view id template */
  viewIdTemplate?: string;
};

/** shared tracks composition 的 plain authoring 输入 */
export type InputPlotScaffold = Omit<SharedScaffold, 'kind' | 'coordinate'> & {
  /** scaffold 内 track 使用的坐标系；缺省继承 Plot 坐标系 */
  coordinate?: SharedScaffold['coordinate'];
  /** 当前 scaffold arrangement 的间距配置 */
  spacing?: PlotComposition['spacing'];
  /** 当前 scaffold arrangement 的 scale、axis 与 grid resolve 配置 */
  resolve?: PlotComposition['resolve'];
};

/** 标记数组中可能提供位置轴绑定的字段；联合类型按成员判断 */
type PlotAxisBinding<TMark> = TMark extends unknown
  ? NonNullable<TMark[Extract<keyof TMark, 'xAxisId' | 'yAxisId'>]>
  : never;

/** 创建 Plot Source IR 的无框架输入；空间来源为 coordinate、composition 或在归一化时展开的拓扑/轴绑定简写 */
export type InputPlot<TMark extends InputPlotMark = InputPlotMark> = Omit<
  IRPlot,
  'namespace' | 'type' | 'marks' | 'guides'
> & {
  /** Plot mark 列表，可使用 authoring-only binding 字段 */
  marks: Array<TMark>;
  /** Plot guide 列表，可使用 authoring-only binding 字段 */
  guides?: Array<InputPlotGuide>;
  /** 待展开的 facet 声明 */
  facets?: Array<InputPlotFacet>;
  /** 待展开的 shared scaffold 声明 */
  scaffolds?: Array<InputPlotScaffold>;
} & (
    | { coordinate: IRPlotCoordinateOperation }
    | { composition: PlotComposition }
    | { facets: Array<InputPlotFacet> }
    | { scaffolds: Array<InputPlotScaffold> }
    | ([PlotAxisBinding<TMark>] extends [never] ? never : unknown)
  );

/** 共享 binding normalization 的上下文 */
export type PlotBindingsNormalizationContext = {
  /** 待规范化的 mark */
  marks: ReadonlyArray<InputPlotMark>;
  /** 待规范化的 guide */
  guides: ReadonlyArray<InputPlotGuide>;
  /** 现有 scale 声明 */
  scales: ReadonlyArray<IRPlotScaleOperation>;
  /** Plot 默认坐标系 */
  coordinate?: IRPlotCoordinateOperation;
  /** 显式 composition；不能与 facet / scaffold sugar 混用 */
  composition?: IRPlot['composition'];
  /** 待展开的 facet 声明 */
  facets: ReadonlyArray<InputPlotFacet>;
  /** 待展开的 shared scaffold 声明 */
  scaffolds: ReadonlyArray<InputPlotScaffold>;
};

/** 共享 binding normalization 的 Plot Source IR 结果 */
export type PlotBindingsNormalizationResult = {
  /** 已移除 authoring-only 字段的 mark */
  marks: Array<IRPlotMark>;
  /** 已移除 authoring-only 字段的 guide */
  guides: Array<IRPlotGuide>;
  /** 轴绑定展开后的 scale */
  scales: Array<IRPlotScaleOperation>;
  /** 未使用 composition 时的 canonical 坐标系 */
  coordinate?: IRPlotCoordinateOperation;
  /** 显式或由 binding sugar 展开的 composition */
  composition?: IRPlot['composition'];
};
