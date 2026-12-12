import type { RequireExactlyOne } from '@retikz/foundation';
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

/**
 * 视图或作用域绑定简写；可以全部省略，指定时仅允许选择其中一种绑定键
 * @template TKey 允许使用的绑定键名联合类型
 */
export type PlotViewBinding<TKey extends string> = Partial<RequireExactlyOne<Record<TKey, string>>>;

/** Plot 图元的编写输入 */
export type InputPlotMark =
  | (Exclude<PlotAxisBindableMark, IRPlotPathMark> &
      PlotViewBinding<'coordinateView' | 'facetId' | 'trackId' | 'xAxisId' | 'yAxisId'>)
  | (InputPlotPathMark & { type: 'path' })
  | (Exclude<IRPlotMark, PlotAxisBindableMark> &
      PlotViewBinding<'coordinateView' | 'facetId' | 'trackId'> & { xAxisId?: never; yAxisId?: never });

/** Plot 引导元素的编写输入 */
export type InputPlotGuide = IRPlotGuide & PlotViewBinding<'coordinateView' | 'facetId' | 'scaffoldId' | 'trackId'>;

/** 分面组合布局的编写输入 */
export type InputPlotFacet = Omit<IRPlotFacetConfiguration, 'row' | 'column'> & {
  /** 行方向分面字段名或完整维度配置 */
  row?: string | NonNullable<IRPlotFacetConfiguration['row']>;
  /** 列方向分面字段名或完整维度配置 */
  column?: string | NonNullable<IRPlotFacetConfiguration['column']>;
  /** 分面模板对应的坐标视图 ID */
  view?: string;
  /** 每个分面面板使用的坐标系配置 */
  coordinate?: IRPlotCoordinateOperation;
  /** 生成分面面板时的视图 ID 模板 */
  viewIdTemplate?: string;
};

/** 共享轨道组合布局的编写输入 */
export type InputPlotScaffold = Omit<SharedScaffold, 'kind' | 'coordinate'> & {
  /** 轨道内使用的坐标系；缺省继承 Plot 坐标系 */
  coordinate?: SharedScaffold['coordinate'];
  /** 当前轨道排列的间距配置 */
  spacing?: PlotComposition['spacing'];
  /** 当前轨道排列的比例尺、坐标轴与网格合并解析策略 */
  resolve?: PlotComposition['resolve'];
};

/** 标记数组中可能提供位置轴绑定的字段；联合类型按成员判断 */
type PlotAxisBinding<TMark> = TMark extends unknown
  ? NonNullable<TMark[Extract<keyof TMark, 'xAxisId' | 'yAxisId'>]>
  : never;

/**
 * 创建 `IRPlot` 的框架无关编写输入；空间定义可来自 `coordinate`、`composition` 或归一化时展开的拓扑与轴绑定简写
 * @template TMark 图元列表中各成员的输入类型
 */
export type InputPlot<TMark extends InputPlotMark = InputPlotMark> = Omit<
  IRPlot,
  'namespace' | 'type' | 'marks' | 'guides'
> & {
  /** Plot 图元列表，支持编写期视图与坐标轴绑定字段 */
  marks: Array<TMark>;
  /** Plot 引导元素列表，支持编写期视图绑定字段 */
  guides?: Array<InputPlotGuide>;
  /** 待展开的分面声明列表 */
  facets?: Array<InputPlotFacet>;
  /** 待展开的共享轨道声明列表 */
  scaffolds?: Array<InputPlotScaffold>;
} & (
    | { coordinate: IRPlotCoordinateOperation }
    | { composition: PlotComposition }
    | { facets: Array<InputPlotFacet> }
    | { scaffolds: Array<InputPlotScaffold> }
    | ([PlotAxisBinding<TMark>] extends [never] ? never : unknown)
  );

/** 绑定简写归一化的输入上下文 */
export type PlotBindingsNormalizationContext = {
  /** 待归一化的图元列表 */
  marks: ReadonlyArray<InputPlotMark>;
  /** 待归一化的引导元素列表 */
  guides: ReadonlyArray<InputPlotGuide>;
  /** 现有比例尺声明 */
  scales: ReadonlyArray<IRPlotScaleOperation>;
  /** Plot 默认坐标系 */
  coordinate?: IRPlotCoordinateOperation;
  /** 显式组合布局；不能与分面或轨道绑定简写混用 */
  composition?: IRPlot['composition'];
  /** 待展开的分面声明 */
  facets: ReadonlyArray<InputPlotFacet>;
  /** 待展开的共享轨道声明 */
  scaffolds: ReadonlyArray<InputPlotScaffold>;
};

/** 绑定简写归一化产出的 `IRPlot` 字段片段 */
export type PlotBindingsNormalizationResult = {
  /** 已剥离编写期绑定字段的图元列表 */
  marks: Array<IRPlotMark>;
  /** 已剥离编写期绑定字段的引导元素列表 */
  guides: Array<IRPlotGuide>;
  /** 轴绑定展开后的比例尺列表 */
  scales: Array<IRPlotScaleOperation>;
  /** 未使用组合布局时的规范坐标系 */
  coordinate?: IRPlotCoordinateOperation;
  /** 显式提供或由绑定简写展开得到的组合布局 */
  composition?: IRPlot['composition'];
};
