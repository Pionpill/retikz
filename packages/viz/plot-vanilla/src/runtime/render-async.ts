import type { DataLineageEvent, DataInputBindings, DataTransformExecutor } from '@retikz/data';
import type { IRPlot } from '@retikz/plot';
import { readPreparedPlotLineage, preparePlotData } from '@retikz/plot';
import { embed, compileToScene, renderToSvg, scene } from '@retikz/vanilla';

import { plotInputEmbedAdapter } from '../adapter';
import type { PlotRenderLineageOptions, PlotRenderLineageResult, PlotRenderOptions } from './render-plot';

/**
 * 异步 Plot 渲染的执行器与取消配置
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type PlotRenderAsyncRuntimeOptions<TSource> = Readonly<{
  /** 本次异步执行所用的数据变换执行器 */
  dataTransformExecutor?: DataTransformExecutor<TSource>;
  /** 用于中止本次数据准备与计算的取消信号 */
  signal?: AbortSignal;
}>;

/**
 * 异步 Plot 默认渲染配置
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源；默认 `never` 表示不接入原生源
 */
export type PlotRenderAsyncOptions<TSource = never> = PlotRenderOptions & PlotRenderAsyncRuntimeOptions<TSource>;

/**
 * 异步 Plot 血缘模式渲染配置
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源；默认 `never` 表示不接入原生源
 */
export type PlotRenderAsyncLineageOptions<TSource = never> = PlotRenderLineageOptions &
  PlotRenderAsyncRuntimeOptions<TSource>;

type AsyncPlotRenderer = {
  /**
   * 异步完成数据准备并渲染 Plot，返回 SVG 字符串与图元血缘产物
   * @template TSource 数据绑定与执行器支持的原生源类型，默认 `never` 表示不接入原生源
   * @param spec Plot 根 IR 节点
   * @param dataBindings 按引用名索引的数据输入绑定
   * @param options 启用血缘采集的异步渲染选项
   * @returns 包含 SVG 字符串与图元血缘的结果
   */
  <TSource = never>(
    spec: IRPlot,
    dataBindings: DataInputBindings<TSource>,
    options: PlotRenderAsyncLineageOptions<TSource>,
  ): Promise<PlotRenderLineageResult>;
  /**
   * 异步完成数据准备并渲染 Plot，返回 SVG 字符串
   * @template TSource 数据绑定与执行器支持的原生源类型，默认 `never` 表示不接入原生源
   * @param spec Plot 根 IR 节点
   * @param dataBindings 按引用名索引的数据输入绑定
   * @param options 异步渲染选项
   * @returns 渲染得到的 SVG 字符串
   */
  <TSource = never>(
    spec: IRPlot,
    dataBindings: DataInputBindings<TSource>,
    options?: PlotRenderAsyncOptions<TSource>,
  ): Promise<string>;
};

/** 等待 Plot 数据计算后同步绘图，返回同一数据准备结果的 SVG 与可选链路 */
const renderPlotAsyncImpl = async <TSource = never>(
  spec: IRPlot,
  dataBindings: DataInputBindings<TSource>,
  options: PlotRenderAsyncOptions<TSource> | PlotRenderAsyncLineageOptions<TSource> = {},
): Promise<string | PlotRenderLineageResult> => {
  const { dataTransformExecutor, signal, ...lowerOptions } = options;
  const { lineage: optionsLineage, theme, themeDefinitions, layout } = lowerOptions;
  const lineage = optionsLineage === undefined || optionsLineage === false ? undefined : (optionsLineage.data ?? {});
  const sink = lineage?.sink;
  const pendingEvents: Array<DataLineageEvent> = [];
  const preparation = await preparePlotData(
    spec,
    {
      dataBindings,
      dataTransformExecutor,
      signal,
      lineage: sink === undefined ? lineage : { ...lineage, sink: event => pendingEvents.push(event) },
    },
    lowerOptions,
  );
  const preparedData = await preparation.execute();
  const result = compileToScene(
    scene({
      ...(theme === undefined ? {} : { theme }),
      children: [embed({ adapter: plotInputEmbedAdapter, props: { spec, preparedData, lowerOptions } })],
    }),
    {
      compile: { themeDefinitions },
    },
  );

  const svg = renderToSvg(result.scene, {
    output: { width: layout?.width, height: layout?.height },
  });
  if (optionsLineage === undefined || optionsLineage === false) return svg;

  const resultLineage = readPreparedPlotLineage(spec, preparedData, options);
  if (sink !== undefined) for (const event of pendingEvents) sink(event);
  return {
    svg,
    lineage: resultLineage,
  };
};

/** 异步准备数据绑定并渲染 Plot，返回与 `renderPlot` 一致的 SVG 字符串或带血缘产物的对象 */
export const renderPlotAsync = renderPlotAsyncImpl as AsyncPlotRenderer;
