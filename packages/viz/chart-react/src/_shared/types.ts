import type { ChartThemeDefinition } from '@retikz/chart';
import type { InputChartPanel } from '@retikz/chart-vanilla';
import type { DataRecord } from '@retikz/data';
import type { PreparedPlotData } from '@retikz/plot';
import type { PlotsLoweringOptions } from '@retikz/plot';
import type { FC } from 'react';

/**
 * Chart React 组件的外层宿主 Scope 面板属性
 * @description `panel` 配置图表在父 Scope 中的定位、变换、层级、裁剪与主题，与图表自身的 `id`、`layout` 及主题相互独立
 */
export type ChartPanelProps = Readonly<{
  /** 包裹在图表外层的可选宿主面板配置 */
  panel?: InputChartPanel;
}>;

/** Chart React 组件的命名主题与 Plot lowering 运行时选项 */
export type ChartThemeDefinitionsProps = Readonly<{
  /** 当前图表可见的命名 Chart 主题定义列表 */
  chartThemeDefinitions?: ReadonlyArray<ChartThemeDefinition>;
  /** 透传给 Plot lowering 的运行时选项 */
  lowerOptions?: PlotsLoweringOptions;
}>;

/** Chart React 组件的运行时数据属性（`rows` 与 `preparedData` 二选一，也可通过 `<ChartData>` 提供） */
export type ChartDataRuntimeProps =
  | {
      /** 直接传入的数据行数组，与 `preparedData` 互斥 */
      rows?: Array<DataRecord>;
      preparedData?: never;
    }
  | {
      /** 已预先准备好的 Plot 数据集，与 `rows` 互斥 */
      preparedData: PreparedPlotData;
      rows?: never;
    };

/**
 * 可嵌入 Chart React component 的静态 Vanilla Input 契约
 * @template TProps 具体图表 React 组件或声明组件接受的属性类型
 * @template TInput 交给 Vanilla factory 与嵌入 adapter 的领域输入类型
 * @template TAdapter 嵌入适配器类型，绑定同步下沉能力
 */
export type InputEmbeddableChartComponent<TProps, TInput, TAdapter> = FC<TProps> & {
  /** React 调试工具中显示的组件名称 */
  displayName?: string;
  /** 标识该组件可作为 Tier 2 嵌入内容收集 */
  isTier2Embeddable: true;
  /** 消费组件生成输入的 Vanilla 嵌入 adapter */
  inputEmbedAdapter: TAdapter;
  /** 把 React 作者属性转换为领域输入 */
  createInputEmbedProps: (props: Readonly<Record<string, unknown>>) => TInput;
};
