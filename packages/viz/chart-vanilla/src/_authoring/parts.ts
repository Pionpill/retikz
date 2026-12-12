import type { IRChartSource } from '@retikz/chart';
import type { CoreProviderContribution } from '@retikz/core';
import type { DataRecord } from '@retikz/data';
import type { PreparedPlotData } from '@retikz/plot';
import type { PlotsLoweringOptions } from '@retikz/plot';

import type { InputChartCoordinate, InputChartPresentation } from '../_normalize/chart';
import type { InputChartRuntime, InputChartPanel } from '../_shared';
import type { InputChartCommon } from './types';

/** 未显式提供 dataRef 时使用的稳定数据引用 */
const DEFAULT_CHART_DATA_REFERENCE = 'chart.data';

/**
 * Typed Chart factory 在 Source 与运行时之间传递的共享拆分结果
 * @template TSource 当前 chartType 的精确 Chart 输入声明类型，关联 recipe 与运行时组装
 */
type TypedChartParts<TSource extends IRChartSource> = Readonly<{
  /** 将进入精确 Chart Source 的根字段 */
  root: InputChartPresentation &
    Readonly<{
      /** 图表的作者身份 */
      id?: string;
      /** 图表引用的数据源名称及字段模型 */
      data: TSource['data'];
      /** 根级稀疏数据执行配置 */
      dataExecution?: TSource['dataExecution'];
      /** 图表的外层尺寸声明 */
      layout?: TSource['layout'];
      /** 待归一化的根坐标系声明 */
      coordinate?: InputChartCoordinate;
      /** 图表表面背景样式 */
      background?: TSource['background'];
      /** 沿正式输入路径组织的稀疏默认值 */
      defaultChart?: TSource['defaultChart'];
      /** 显式追加或覆盖的 Plot 所属配置 */
      plotExtension?: TSource['plotExtension'];
    }>;
  /** 由直接行数据构造的具名数据集 */
  datasets: Readonly<Record<string, Array<DataRecord>>>;
  /** 已完成准备的 Plot 运行时数据集 */
  preparedData?: PreparedPlotData;
  /** 当前 chartType 可用的主题定义 */
  chartThemeDefinitions?: InputChartCommon<TSource>['chartThemeDefinitions'];
  /** 共享 Plot 下沉能力及定义的选项 */
  lowerOptions?: PlotsLoweringOptions;
  /** 在图表外包裹的可选面板输入 */
  panel?: InputChartPanel;
}>;

/**
 * 将类型化图表输入拆分为可序列化的 Source 根字段与运行时配置
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 * @param input 包含数据、展示槽位、布局与运行时选项的图表输入
 * @returns 拆分后的 Source 根字段、具名数据集与运行时选项
 */
export const typedChartPartsOf = <TSource extends IRChartSource>(
  input: InputChartCommon<TSource>,
): TypedChartParts<TSource> => {
  const {
    rows,
    dataRef,
    dataModel,
    layout,
    coordinate,
    id,
    chartThemeDefinitions,
    background,
    defaultChart,
    lowerOptions,
    panel,
    dataExecution,
    plotExtension,
    preparedData,
  } = input;
  const reference = dataRef ?? DEFAULT_CHART_DATA_REFERENCE;

  return {
    root: {
      ...(input.title === undefined ? {} : { title: input.title }),
      ...(input.subtitle === undefined ? {} : { subtitle: input.subtitle }),
      ...(input.note === undefined ? {} : { note: input.note }),
      ...(input.source === undefined ? {} : { source: input.source }),
      ...(id === undefined ? {} : { id }),
      data: {
        reference,
        ...(dataModel === undefined ? {} : { model: dataModel }),
      },
      ...(dataExecution === undefined ? {} : { dataExecution }),
      ...(layout === undefined ? {} : { layout }),
      ...(coordinate === undefined ? {} : { coordinate }),
      ...(background === undefined ? {} : { background }),
      ...(defaultChart === undefined ? {} : { defaultChart }),
      ...(plotExtension === undefined ? {} : { plotExtension }),
    },
    datasets: rows === undefined ? {} : { [reference]: rows },
    ...(preparedData === undefined ? {} : { preparedData }),
    ...(chartThemeDefinitions === undefined ? {} : { chartThemeDefinitions }),
    ...(lowerOptions === undefined ? {} : { lowerOptions }),
    ...(panel === undefined ? {} : { panel }),
  };
};

/**
 * 组合规范化后的 Chart Source、拆分出的运行时字段与对应配方 provider contribution
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 * @param source 已规范化的 Chart Source IR
 * @param parts 由 `typedChartPartsOf` 拆分出的运行时部分
 * @param provider 当前 chartType 的 Core provider contribution
 * @returns 供 `lowerChartInput` 消费的运行时输入对象
 */
export const buildChartRuntime = <TSource extends IRChartSource>(
  source: TSource,
  parts: TypedChartParts<TSource>,
  provider: CoreProviderContribution,
): InputChartRuntime<TSource> => ({
  source,
  datasets: parts.datasets,
  ...(parts.preparedData === undefined ? {} : { preparedData: parts.preparedData }),
  chartProviderContribution: provider,
  ...(parts.lowerOptions === undefined ? {} : { lowerOptions: parts.lowerOptions }),
  ...(parts.panel === undefined ? {} : { panel: parts.panel }),
});

/**
 * 提取图表作者输入中属于 `recipe` 的字段
 * @template TEncodings 当前配方的字段映射类型
 * @template TProperties 当前配方的常量属性类型
 * @template TGuides 当前配方的 guide 开关配置类型
 * @template TMarks 当前配方的作者侧图元列表类型
 * @param input 包含 `encodings` 及可选 `properties`、`guides`、`marks` 的输入对象
 * @returns 仅保留已定义 recipe 字段的浅拷贝对象
 */
export const buildChartRecipeInput = <TEncodings, TProperties, TGuides, TMarks>(input: {
  encodings: TEncodings;
  properties?: TProperties;
  guides?: TGuides;
  marks?: TMarks;
}) => ({
  encodings: input.encodings,
  ...(input.properties === undefined ? {} : { properties: input.properties }),
  ...(input.guides === undefined ? {} : { guides: input.guides }),
  ...(input.marks === undefined ? {} : { marks: input.marks }),
});
