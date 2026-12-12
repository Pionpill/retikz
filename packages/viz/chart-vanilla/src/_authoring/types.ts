import type { ChartThemeDefinition, IRChartSource } from '@retikz/chart';
import type { IRScene, ThemeDefinition } from '@retikz/core';
import type { DataRecord } from '@retikz/data';
import type { RequireExactlyOne } from '@retikz/foundation';
import type { PreparedPlotData } from '@retikz/plot';
import type { PlotsLoweringOptions } from '@retikz/plot';

import type { InputChartCoordinate, InputChartPresentation } from '../_normalize/chart';
import type { InputChartPanel } from '../_shared';

/**
 * 各具体图表在 Vanilla 入口共用的配置字段
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 */
export type InputChartCommon<TSource extends IRChartSource> = InputChartPresentation &
  RequireExactlyOne<{
    /** 直接传入的行数据数组，与 `preparedData` 二选一 */
    rows: Array<DataRecord>;
    /** 已预先准备好的 Plot 数据集，与 `rows` 二选一 */
    preparedData: PreparedPlotData;
  }> &
  Readonly<{
    /** 根级数据执行配置 */
    dataExecution?: TSource['dataExecution'];
    /**
     * 图表引用的数据集名称
     * @default 'chart.data'
     */
    dataRef?: string;
    /** 可选的字段语义数据模型 */
    dataModel?: TSource['data']['model'];
    /** 图表外层布局配置（宽高、内边距与槽位间距） */
    layout?: TSource['layout'];
    /** 图表根级坐标系选择 */
    coordinate?: InputChartCoordinate;
    /** 图表的可选稳定标识 */
    id?: string;
    /** 图表表面的背景样式 */
    background?: TSource['background'];
    /** 图表外壳的稀疏默认配置 */
    defaultChart?: TSource['defaultChart'];
    /** 宿主 Scene 的 Core 主题配置 */
    theme?: IRScene['theme'];
    /** 当前编译边界可见的命名 Chart 主题定义 */
    chartThemeDefinitions?: ReadonlyArray<ChartThemeDefinition>;
    /** 透传给 Plot lowering 的运行时选项 */
    lowerOptions?: PlotsLoweringOptions;
    /** 包裹在图表外层的可选宿主 Scope 面板配置 */
    panel?: InputChartPanel;
    /** 宿主 Scene 的 Core 主题定义列表 */
    themeDefinitions?: ReadonlyArray<ThemeDefinition>;
    /** 显式补充的 Plot 级配置片段 */
    plotExtension?: TSource['plotExtension'];
  }>;

/**
 * 从精确 Chart Source 类型推导对应的无框架 normalizer 输入类型
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 */
export type InputTypedChart<TSource extends { data: object; recipe: object }> = InputChartPresentation &
  Omit<TSource, 'namespace' | 'type' | 'presentation' | 'recipe' | 'coordinate'> &
  Readonly<{
    /** 接受作者简写的根坐标系输入 */
    coordinate?: InputChartCoordinate;
  }> &
  Omit<TSource['recipe'], 'chartType'>;
