import type { JsonObject } from '@retikz/foundation';
import type {
  IRPlot,
  IRPlotGuide,
  IRPlotScaleOperation,
  IRPlotFacetOptions,
  IRPlotPartitionDimension,
} from '@retikz/plot';
import { BuiltinPlotCoordinate, BuiltinPlotScale, PlotGuide } from '@retikz/plot';

import type {
  ChartGuideDefaultsResolveContext,
  ChartRecipeResolution,
  ChartRecipeResolveContext,
  ChartSemanticMarkResolution,
  ChartEncodingSpatialResolution,
} from '../contract';
import { ChartEncodingSpatialKind } from '../contract';
import type { IRChartRecipeGuides } from '../schemas';

/**
 * 生成配方内部使用的稳定 Plot 成员标识
 * @param chartType 全局唯一的配方类型名
 * @param target 成员角色或目标名（如 `'scale.x'`）
 * @returns 形如 `__chart.<chartType>.<target>` 的稳定标识
 */
export const chartRecipeId = (chartType: string, target: string): string => `__chart.${chartType}.${target}`;

/**
 * 为指定 chartType 构建默认二维笛卡尔坐标系与线性 x / y 比例尺
 * @param chartType 全局唯一的配方类型名
 * @returns 包含默认线性比例尺元组与笛卡尔坐标系配置的对象
 */
export const chartCartesian2DOf = (
  chartType: string,
): Readonly<{
  scales: readonly [IRPlotScaleOperation, IRPlotScaleOperation];
  coordinate: NonNullable<IRPlot['coordinate']>;
}> => {
  const x = chartRecipeId(chartType, 'scale.x');
  const y = chartRecipeId(chartType, 'scale.y');

  return {
    scales: [
      { type: BuiltinPlotScale.Linear, name: x },
      { type: BuiltinPlotScale.Linear, name: y },
    ],
    coordinate: { type: BuiltinPlotCoordinate.Cartesian2D, x, y },
  };
};

/**
 * 创建配方默认的 x / y 轴 guide 列表
 * @description 具体显示开关由 `recipe.guides` 在 guide 默认值阶段按需应用
 * @returns 包含 x 轴与 y 轴的默认 guide 列表
 */
export const chartAxisGuidesOf = (): ReadonlyArray<IRPlotGuide> => [
  {
    type: PlotGuide.Axis,
    dimension: 'x',
  },
  {
    type: PlotGuide.Axis,
    dimension: 'y',
  },
];

/**
 * 为指定 chartType 组装默认笛卡尔 scaffold、附加比例尺与 guide
 * @param chartType 全局唯一的配方类型名
 * @param semanticMarks 配方生成的非空内建语义图元组
 * @param options 可选的附加比例尺与附加 guide 列表
 * @returns 包含可替换 scaffold 与语义图元组的配方解析结果
 */
export const chartResolutionOf = (
  chartType: string,
  semanticMarks: readonly [ChartSemanticMarkResolution, ...Array<ChartSemanticMarkResolution>],
  options: Readonly<{
    scales?: ReadonlyArray<IRPlotScaleOperation>;
    guides?: ReadonlyArray<IRPlotGuide>;
  }> = {},
): ChartRecipeResolution => {
  const cartesian = chartCartesian2DOf(chartType);
  const scales = [...cartesian.scales, ...(options.scales ?? [])];
  const guides = [...chartAxisGuidesOf(), ...(options.guides ?? [])];

  return {
    scaffold: {
      scales: scales.map(value => ({ value, replaceable: true })),
      spatial: { coordinate: cartesian.coordinate, replaceable: true },
      guides: { value: guides, replaceable: true },
    },
    semanticMarks,
  };
};

/**
 * 根据 `recipe.guides` 的稀疏开关过滤并调整默认轴、网格线与图例 guide
 * @description 当 `plotExtension.guides` 已显式替换配方默认 guide 时直接原样返回
 * @param context guide 默认值解析上下文
 * @returns 过滤与调整后的 Plot guide 序列
 */
export const resolveChartGuideDefaults = (context: ChartGuideDefaultsResolveContext): ReadonlyArray<IRPlotGuide> => {
  if (context.source.plotExtension?.guides !== undefined) return context.guides;

  const options = context.source.recipe.guides as IRChartRecipeGuides | undefined;
  const axisEnabled = options?.axis ?? true;
  const grid = options?.grid;
  const legendEnabled = options?.legend ?? true;

  return context.guides.flatMap(guide => {
    if (guide.type === PlotGuide.Axis) {
      if (!axisEnabled) return [];
      if (grid === false) return [{ ...guide, grid: false }];
      if (grid === true && guide.dimension === 'y') return [{ ...guide, grid: true }];
    }

    if (guide.type === PlotGuide.Legend && !legendEnabled) return [];

    return [guide];
  });
};

/**
 * 从配方解析上下文中提取字段映射与常量属性对象
 * @param context 配方解析上下文
 * @returns 包含 `encodings` 与 `properties` 的只读对象
 */
export const chartSlotsOf = (
  context: ChartRecipeResolveContext,
): Readonly<{ encodings: JsonObject; properties: JsonObject }> => ({
  encodings: context.encodings,
  properties: context.properties,
});
type ChartSpatialEncodings = Readonly<{
  row?: string | IRPlotPartitionDimension | Array<IRPlotPartitionDimension>;
  column?: string | IRPlotPartitionDimension | Array<IRPlotPartitionDimension>;
  facet?: IRPlotFacetOptions;
}>;

const partitionDimensionsOf = (
  value: ChartSpatialEncodings['row'],
): IRPlotPartitionDimension | Array<IRPlotPartitionDimension> | undefined => {
  if (value === undefined) return undefined;
  if (typeof value === 'string') return { field: value };
  return value;
};

/**
 * 将 `row`、`column` 与 `facet` 编码解析为分面空间组合配置
 * @param chartType 全局唯一的配方类型名
 * @param encodings 包含可选 `row`、`column`、`facet` 的编码对象
 * @returns 存在 `row` 或 `column` 时返回分面组合配置，否则返回 `undefined`
 */
export const chartSpatialResolutionOf = (
  chartType: string,
  encodings: ChartSpatialEncodings,
): ChartEncodingSpatialResolution | undefined => {
  const row = partitionDimensionsOf(encodings.row);
  const column = partitionDimensionsOf(encodings.column);
  if (row === undefined && column === undefined) return undefined;

  return {
    kind: ChartEncodingSpatialKind.Facet,
    id: chartRecipeId(chartType, 'composition.facet'),
    view: chartRecipeId(chartType, 'view.main'),
    ...(row === undefined ? {} : { row }),
    ...(column === undefined ? {} : { column }),
    options: encodings.facet ?? {},
  };
};
