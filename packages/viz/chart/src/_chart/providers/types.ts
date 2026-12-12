import type { CoreProviderContribution, CanonicalTheme } from '@retikz/core';
import type { PlotDefinitions } from '@retikz/plot';
import type { ZodType } from 'zod';

import type {
  AnyChartRecipeDefinition,
  ChartEncodingRuntime,
  ChartRecipeDefinition,
  ChartThemeDefinition,
} from '../contract';
import type { IRChartSource } from '../schemas';

/** Chart 编码解析阶段与 Plot 共享的运行期定义选项 */
export type ChartRuntimeDefinitionOptions = Readonly<
  Pick<
    PlotDefinitions,
    'coordinates' | 'transforms' | 'statisticsReducers' | 'regressions' | 'rowSelectors' | 'scales' | 'channels'
  >
>;

/** 当前 Core composite contribution 携带的单个 Chart recipe 运行时项 */
export type ChartRecipeProviderContribution = Readonly<{
  /** 当前 provider 所属的稳定 Chart family */
  family: string;
  /** 当前 provider 唯一携带的泛型已擦除 recipe Definition */
  recipe: AnyChartRecipeDefinition;
  /** 当前编译边界可见的命名主题 Definition */
  chartThemeDefinitions: ReadonlyArray<ChartThemeDefinition>;
  /** 与同次 Plot lowering 共享的运行期定义配置 */
  runtimeDefinitions?: ChartRuntimeDefinitionOptions;
}>;

/**
 * registry 入口接收的精确 Chart recipe contribution
 * @template TSource 当前 chartType 的精确 Chart 输入声明类型，关联 recipe 与运行时组装
 */
export type InputChartRecipeProviderContribution<TSource extends IRChartSource> = Omit<
  ChartRecipeProviderContribution,
  'recipe'
> &
  Readonly<{
    /** 当前贡献安装的精确 chartType 定义 */
    recipe: ChartRecipeDefinition<TSource>;
  }>;

/** 当前 Core compile 边界实际安装的 Chart recipe registry */
export type ChartProviderRegistry = Readonly<{
  /** 当前 composite key 所属 family */
  family: string;
  /** 当前 active chartType 到 recipe Definition 的索引 */
  recipes: ReadonlyMap<string, AnyChartRecipeDefinition>;
  /** 当前 active 编译边界可见的命名主题索引 */
  themes: ReadonlyMap<string, ChartThemeDefinition>;
  /** 由 active recipe schema 派生的临时 Source schema */
  schema: ZodType<IRChartSource>;
  /** 当前编译边界解析得到的编码运行期定义注册表 */
  runtime: ChartEncodingRuntime;
}>;

/** Chart composite 解析阶段使用的主题上下文 */
export type ChartProviderResolveContext = Readonly<{
  /** Core 当前生效的主题 */
  theme: CanonicalTheme;
  /** 当前 active recipe 与 theme 的临时 registry */
  registry: ChartProviderRegistry;
}>;

/** 具体 chartType factory 交给 Vanilla adapter 的 Chart contribution */
export type ChartProviderContribution = CoreProviderContribution;
