import type { ExternalDatasets } from '@retikz/data';
import type { RequireExactlyOne } from '@retikz/foundation';
import type { IRPlot, PlotsLoweringOptions, PreparedPlotData } from '@retikz/plot';
import type { InputScope } from '@retikz/vanilla';

import type { InputPlot } from '../normalize/plot';

/** Plot 嵌入到场景时可选的面板 Scope 输入 */
export type InputPlotPanel = Pick<InputScope, 'clip' | 'position' | 'theme' | 'transforms' | 'zIndex'>;

/** Plot 来源的二选一互斥输入 */
export type PlotSource = RequireExactlyOne<{
  /** 需要经 Plot Vanilla 归一化的编写输入 */
  readonly input: InputPlot;
  /** 已完成的 `IRPlot` 规范 */
  readonly spec: IRPlot;
}>;

/** 传入 `plotInputEmbedAdapter` 的嵌入式 Plot 属性 */
export type InputPlotEmbed = PlotSource &
  RequireExactlyOne<{
    /** 按数据引用名索引的外部行数据集，与 `preparedData` 互斥 */
    readonly datasets: ExternalDatasets;
    /** 已完成的 Plot 数据计算结果，与 `datasets` 互斥 */
    readonly preparedData: PreparedPlotData;
  }> &
  Readonly<{
    /** 将绘图描述下沉为 Core 图元时的运行时选项 */
    lowerOptions?: PlotsLoweringOptions;
    /** 作用于 Plot 根节点的可选面板 Scope 配置 */
    panel?: InputPlotPanel;
  }>;
