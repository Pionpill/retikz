import type { ScaleDefinition } from '@retikz/data';
import type {
  AnyRegressionDefinition,
  AnyRowSelectorDefinition,
  AnyStatisticsReducerDefinition,
  AnyTransformDefinition,
  IRDataTransform,
  IRDataTransformDeclaration,
} from '@retikz/data';
import type { JsonObject, NonEmptyReadonlyArray, ValueOf } from '@retikz/foundation';
import type { AnyChannelDefinition } from '@retikz/plot';
import type {
  AnyCoordinateDefinition,
  IRPlot,
  IRPlotCoordinateOperation,
  IRPlotFacetOptions,
  IRPlotGuide,
  IRPlotMark,
  IRPlotPartitionDimension,
  IRPlotScaleOperation,
} from '@retikz/plot';
import type { ZodType } from 'zod';

import type { IRChartSource } from '../schemas';
import type { ChartMarkBinding } from './mark';

/** 编码解析阶段使用的 Definition 注册表 */
export type ChartEncodingRuntime = Readonly<{
  /** 位置通道的比例尺消费策略 */
  channels?: ReadonlyArray<AnyChannelDefinition>;
  /** Data 与 Plot 变换定义注册表 */
  transforms: ReadonlyMap<string, AnyTransformDefinition>;

  /** 当前编译的回归拟合方法注册表 */
  regressions: ReadonlyMap<string, AnyRegressionDefinition>;
  /** 字段聚合映射可引用的统计归约定义注册表 */
  reducers: ReadonlyMap<string, AnyStatisticsReducerDefinition>;
  /** Data 行选择器定义注册表 */
  selectors: ReadonlyMap<string, AnyRowSelectorDefinition>;
  /** Plot 比例尺定义注册表 */
  scales: ReadonlyMap<string, ScaleDefinition>;
  /** 与 Plot lowering 共享的坐标系定义注册表 */
  coordinates: ReadonlyMap<string, AnyCoordinateDefinition>;
}>;

/** 字段映射解析后的直接字段绑定 */
export type ChartResolvedFieldMapping = Readonly<{
  /** 最终消费方读取的字段名 */
  field: string;
  /** 非位置通道消费方使用的可选具名比例尺 */
  scale?: string;
}>;

/** 编码驱动的 Chart 空间组合类别 */
export const ChartEncodingSpatialKind = {
  /** 由行列字段驱动的分面组合 */
  Facet: 'facet',
} as const;

/** 编码驱动的 Chart 空间组合类别取值 */
export type ChartEncodingSpatialKind = ValueOf<typeof ChartEncodingSpatialKind>;

/** 编码驱动的 Chart 空间组合解析结果 */
export type ChartEncodingSpatialResolution = Readonly<{
  /** 标识由字段映射生成的分面组合 */
  kind: typeof ChartEncodingSpatialKind.Facet;
  /** 分面组合的稳定标识 */
  id: string;
  /** 分面引用的子视图名称 */
  view: string;
  /** 生成分面行的单个或多个维度 */
  row?: IRPlotPartitionDimension | Array<IRPlotPartitionDimension>;
  /** 生成分面列的单个或多个维度 */
  column?: IRPlotPartitionDimension | Array<IRPlotPartitionDimension>;
  /** 控制分面排列及共享行为的 Plot 选项 */
  options: IRPlotFacetOptions;
}>;

/** 精确字段映射计划的解析结果 */
export type ChartEncodingResolution = Readonly<{
  /** 供内建语义图元与作者侧 Chart mark 消费的直接字段投影 */
  encodings: JsonObject;
  /** 按字段槽位顺序派生的聚合数据变换列表 */
  transform: ReadonlyArray<IRDataTransformDeclaration>;
  /** 由字段映射声明的具名比例尺操作 */
  scales: ReadonlyArray<IRPlotScaleOperation>;
  /** `plotExtension` 中被字段映射引用并校验通过的比例尺操作 */
  extensionScales?: ReadonlyArray<IRPlotScaleOperation>;
  /** 位置角色到最终具名比例尺名称的映射 */
  positionScales: Readonly<Record<string, string>>;
  /** 已被显式比例尺替代且无其他消费方的配方默认比例尺名称 */
  removedRecipeScales: ReadonlySet<string>;
  /** 可选的分面空间组合结果 */
  spatial?: ChartEncodingSpatialResolution;
}>;

/**
 * 配方解析精确字段映射所需的上下文
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 */
export type ChartEncodingResolveContext<TSource extends IRChartSource = IRChartSource> = Readonly<{
  /** 已通过精确 schema 校验的 Chart Source */
  source: TSource;
  /** 已通过精确 schema 校验的配方字段映射对象 */
  encodings: TSource['recipe']['encodings'];
  /** 与 Plot lowering 一致的 Definition 注册表 */
  runtime: ChartEncodingRuntime;
}>;

/** recipe 在最终 Chart semantic marks 已确定后补齐 scale 默认值的窄上下文 */
export type ChartScaleDefaultsResolveContext = Readonly<{
  /** 为参与 scale 默认约束的最终 mark 提供稳定 Plot identity */
  identifyMark: (index: number) => string;

  /** 当前 exact schema 已 parse 的 Chart Source */
  source: IRChartSource;
  /** 当前 recipe 的 encoding 解析结果 */
  encodings: ChartEncodingResolution;
  /** authored override 合并后的最终 Chart semantic Plot marks */
  chartMarks: ReadonlyArray<IRPlotMark>;
  /** recipe、encoding 与 Plot extension 合并后的 scale operations */
  scales: ReadonlyArray<IRPlotScaleOperation>;
  /** 最终生效的 coordinate 或 composition */
  spatial: Pick<IRPlot, 'coordinate' | 'composition'>;
}>;

/** Recipe 在最终 Plot scaffold 已合并后补齐 guide 默认值的窄上下文 */
export type ChartGuideDefaultsResolveContext = Readonly<{
  /** 当前 exact schema 已 parse 的 Chart Source */
  source: IRChartSource;
  /** 当前 recipe 的 encoding 解析结果 */
  encodings: ChartEncodingResolution;
  /** authored override 合并后的最终 Chart semantic Plot marks */
  chartMarks: ReadonlyArray<IRPlotMark>;
  /** scale 默认值补齐后的最终 scale operations */
  scales: ReadonlyArray<IRPlotScaleOperation>;
  /** 最终生效的 coordinate 或 composition */
  spatial: Pick<IRPlot, 'coordinate' | 'composition'>;
  /** recipe 与 Plot extension 合并后的 guides */
  guides: ReadonlyArray<IRPlotGuide>;
  /** 与 Plot lowering 共享的 Definition 注册表 */
  runtime: ChartEncodingRuntime;
}>;

/** Recipe schema 解析后的语义 scaffold */
type ChartRecipeScaffold = Readonly<{
  /** Recipe 生成并传入 Plot 的数据变换序列 */
  transform?: ReadonlyArray<IRDataTransform>;
  /** Recipe 生成的 Plot scale 及其可覆盖策略 */
  scales: ReadonlyArray<
    Readonly<{
      /** 绘图比例尺操作 */
      value: IRPlotScaleOperation;
      /** 是否允许 plotExtension 覆盖该 scale */
      replaceable: boolean;
    }>
  >;
  /** Recipe 生成的唯一 coordinate 或 composition 及其可覆盖策略 */
  spatial: Readonly<
    | Readonly<{
        /** 绘图坐标系操作 */
        coordinate: IRPlotCoordinateOperation;
        /** 是否允许 plotExtension 覆盖该 coordinate */
        replaceable: boolean;
      }>
    | Readonly<{
        /** Plot composition 配置 */
        composition: NonNullable<IRPlot['composition']>;
        /** 是否允许 plotExtension 覆盖该 composition */
        replaceable: boolean;
      }>
  >;
  /** Recipe 生成的 Plot guides 及其可覆盖策略 */
  guides?: Readonly<{
    /** Plot guide 序列 */
    value: ReadonlyArray<IRPlotGuide>;
    /** 是否允许 plotExtension 覆盖 guides */
    replaceable: boolean;
  }>;
}>;

/** Recipe semantic mark 与 scaffold 的确定解析结果 */
export type ChartSemanticMarkResolution = Readonly<{
  /** 当前内建语义 mark 对应的 Chart mark kind */
  kind: string;
  /** 当前语义 mark 原子生成的非空、有序 Plot mark 序列 */
  plotMarks: NonEmptyReadonlyArray<IRPlotMark>;
}>;

/** Recipe semantic mark groups 与 scaffold 的确定解析结果 */
export type ChartRecipeResolution = Readonly<{
  /** Recipe 生成的 Plot 公共结构 */
  scaffold: ChartRecipeScaffold;
  /** 当前 chartType 的内建语义 mark groups */
  semanticMarks: NonEmptyReadonlyArray<ChartSemanticMarkResolution>;
}>;

/** Recipe resolver 的窄 typed context */
export type ChartRecipeResolveContext = Readonly<{
  /** 可选的 Chart Source 身份 */
  id?: string;
  /** Chart Source 引用的 Plot 数据 */
  data: IRPlot['data'];
  /** 当前 recipe 经过精确 schema 校验的字段绑定 */
  encodings: JsonObject;
  /** 当前 recipe 经过精确 schema 校验的常量配置 */
  properties: JsonObject;
}>;

/**
 * Chart resolver 消费的根级 encoding / property slots
 * @template TEncodingSlot 当前 recipe 允许的字段映射槽位名称
 */
export type ChartSlotConsumption<TEncodingSlot extends string = string> = Readonly<{
  /** 被消费的 encoding slot 名称 */
  encodings: ReadonlyArray<TEncodingSlot>;
  /** 被消费的 property slot 名称 */
  properties: ReadonlyArray<string>;
}>;

type ChartEncodingSlot<TSource extends IRChartSource> = Extract<keyof TSource['recipe']['encodings'], string>;

/**
 * 一个 chartType 的精确配方定义
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 */
export type ChartRecipeDefinition<TSource extends IRChartSource = IRChartSource> = Readonly<{
  /** 全局唯一的配方判别值 */
  chartType: string;
  /** 精确 schema、调度、消费检查与图元继承共用的有序编码槽位列表 */
  encodingSlots: ReadonlyArray<ChartEncodingSlot<TSource>>;
  /** 当前 chartType 对应的完整精确 Chart Source schema */
  schema: ZodType<TSource>;
  /** 内建配方解析器消费的根级槽位；encoding 成员须来自 `encodingSlots` */
  consumes: ChartSlotConsumption<ChartEncodingSlot<TSource>>;
  /** 当前配方按顺序允许使用的作者侧 Chart mark 绑定 */
  marks: ReadonlyArray<ChartMarkBinding>;
  /** 将当前 chartType 的精确字段映射解析为直接绑定与 Plot 操作 */
  resolveEncodings: (context: ChartEncodingResolveContext<TSource>) => ChartEncodingResolution;
  /** 将当前配方意图解析为 Plot 公共结构与内建语义图元 */
  resolve: (context: ChartRecipeResolveContext) => ChartRecipeResolution;
  /** 按最终 Chart 语义图元补齐比例尺默认值，保留显式声明的值 */
  resolveScaleDefaults?: (context: ChartScaleDefaultsResolveContext) => ReadonlyArray<IRPlotScaleOperation>;
  /** 按最终比例尺与空间配置补齐配方默认 guide，保留显式声明的 guides */
  resolveGuideDefaults?: (context: ChartGuideDefaultsResolveContext) => ReadonlyArray<IRPlotGuide>;
}>;

/** 异构注册表保存的泛型擦除版 Chart 配方定义 */
export type AnyChartRecipeDefinition = ChartRecipeDefinition<IRChartSource>;

/**
 * 定义一个 Chart 配方
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 * @param definition 配方定义对象
 * @returns 原样返回传入的配方定义
 */
export const defineChartRecipe = <TSource extends IRChartSource>(
  definition: ChartRecipeDefinition<TSource>,
): ChartRecipeDefinition<TSource> => definition;

/**
 * 在异构注册表边界擦除配方的精确 Source 泛型
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 * @param definition 精确类型的 Chart 配方定义
 * @returns 泛型擦除后的 Chart 配方定义
 */
export const eraseChartRecipeDefinition = <TSource extends IRChartSource>(
  definition: ChartRecipeDefinition<TSource>,
): AnyChartRecipeDefinition => definition as unknown as AnyChartRecipeDefinition;
