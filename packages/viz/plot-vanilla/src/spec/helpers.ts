import type { ExternalDatasets } from '@retikz/data';
import type { IRPlot, PlotsLoweringOptions } from '@retikz/plot';
import type { InputEmbed } from '@retikz/vanilla';
import { embed } from '@retikz/vanilla';

import { plotInputEmbedAdapter } from '../adapter';
import type { InputPlot, InputPlotMark } from '../normalize/plot';
import { normalizePlot } from '../normalize/plot';
import type { InputPlotEmbed, PlotSource } from './types';

/**
 * 从 Plot 编写输入创建标准 `IRPlot`
 * @template TMark 输入中包含的图元类型
 * @param input Plot 编写输入
 * @returns 归一化后的 `IRPlot`
 */
export const plot = <TMark extends InputPlotMark>(input: InputPlot<TMark>): IRPlot => normalizePlot(input);

/**
 * 将显式 `PlotSource` 收敛为 `IRPlot`；若本身已是 `spec` 则直接返回原对象
 * @param source 二选一的 Plot 编写输入或已完成 IR
 * @returns 对应的 `IRPlot`
 */
export const normalizePlotSource = (source: PlotSource): IRPlot =>
  source.input === undefined ? source.spec : normalizePlot(source.input);

/**
 * 构造可由 `plotInputEmbedAdapter` 消费的 `InputEmbed`
 * @param source Plot 编写输入或已完成 IR
 * @param datasets 按引用名索引的外部行数据集
 * @param lowerOptions 可选的 Plot 下沉与编译选项
 * @returns 可嵌入场景树的 `InputEmbed<InputPlotEmbed>`
 */
export const embedPlot = (
  source: PlotSource,
  datasets: ExternalDatasets,
  lowerOptions?: PlotsLoweringOptions,
): InputEmbed<InputPlotEmbed> => {
  const id = source.input === undefined ? source.spec.id : source.input.id;
  return embed({
    adapter: plotInputEmbedAdapter,
    ...(id === undefined ? {} : { id }),
    props: {
      ...source,
      datasets,
      ...(lowerOptions === undefined ? {} : { lowerOptions }),
    },
  });
};
