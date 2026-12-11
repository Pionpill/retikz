import { prepareChartData } from '@retikz/chart';
import type { IRChartSource } from '@retikz/chart';
import type { CoreProviderContribution } from '@retikz/core';
import type { PlotDataPreparationOptions, PlotsLoweringOptions } from '@retikz/plot';
import type { CompileResult } from '@retikz/reconciler';
import type { ProcessOptions, RenderToStringOptions } from '@retikz/vanilla';
import { renderToSvg, scene, compileToScene, embed } from '@retikz/vanilla';
import type { AnyInputEmbed } from '@retikz/vanilla';

import { lowerChartInput } from '../_shared';
import type { InputChartPanel, InputChartHostTheme } from '../_shared';

/** Chart 服务端渲染选项 */
export type ChartRenderOptions = RenderToStringOptions & Pick<ProcessOptions, 'compile'>;

/** Chart 单次编译与服务端渲染结果 */
export type ChartRenderResult = Readonly<{
  /** 从同一个 `CompileResult` 场景渲染出的 SVG */
  svg: string;
  /** 该 SVG 直接使用的 Core 编译结果 */
  compileResult: CompileResult;
}>;

/**
 * Chart 异步服务端渲染选项
 * @template TSource 数据执行器消费的原生源句柄类型，默认为 `never`
 */
export type ChartRenderAsyncOptions<TSource = never> = ChartRenderOptions &
  InputChartHostTheme &
  Omit<PlotDataPreparationOptions<TSource>, 'lineage'> & {
    /** 与当前 Chart recipe 配套的 provider */
    chartProviderContribution: CoreProviderContribution;
    /** 领域准备与同步绘图共享的配置 */
    lowerOptions?: PlotsLoweringOptions;
    /** Chart 的宿主面板 */
    panel?: InputChartPanel;
  };

type InputChartRender = AnyInputEmbed & { props: InputChartHostTheme & { layout?: IRChartSource['layout'] } };

/** 为同步与异步渲染组装一致的 Scene 与 Core 编译选项 */
const chartRenderRequest = (input: InputChartRender, compile: ChartRenderOptions['compile']) => {
  const themeDefinitions =
    input.props.themeDefinitions === undefined
      ? compile?.themeDefinitions
      : compile?.themeDefinitions === undefined
        ? input.props.themeDefinitions
        : [...input.props.themeDefinitions, ...compile.themeDefinitions];
  const layout = input.props.layout;

  return {
    source: scene({
      ...(layout?.width !== undefined && layout.height !== undefined
        ? { viewBox: { x: 0, y: 0, width: layout.width, height: layout.height } }
        : {}),
      ...(input.props.theme === undefined ? {} : { theme: input.props.theme }),
      children: [input],
    }),
    compile: { ...compile, ...(themeDefinitions === undefined ? {} : { themeDefinitions }) },
  };
};

/**
 * 通过单次同步 Core 编译将图表节点渲染为 SVG 字符串并返回完整编译结果
 * @param input 由各具体图表工厂函数（如 `scatterChart`、`lineChart`）创建的 `InputEmbed` 节点
 * @param options 可选的 SVG 序列化与 Core 编译选项，默认为空对象
 * @returns 包含渲染出的 SVG 字符串与对应 `CompileResult` 的结果对象
 */
export const renderChart = (input: InputChartRender, options: ChartRenderOptions = {}): ChartRenderResult => {
  const { compile, ...renderOptions } = options;
  const request = chartRenderRequest(input, compile);
  const result = compileToScene(request.source, { compile: request.compile });

  return { svg: renderToSvg(result.scene, renderOptions), compileResult: result };
};

/**
 * 先异步准备 Chart Source 所需的全部 Plot 数据，再同步编译并渲染为 SVG
 * @template TSource 数据执行器消费的原生源句柄类型，默认为 `never`
 * @param source 已组装的 Chart Source IR
 * @param options 包含对应配方 provider、数据源绑定、主题与渲染配置的异步选项
 * @returns 解析为 SVG 字符串与对应 `CompileResult` 的 Promise
 */
export const renderChartAsync = async <TSource = never>(
  source: IRChartSource,
  options: ChartRenderAsyncOptions<TSource>,
): Promise<ChartRenderResult> => {
  const {
    chartProviderContribution,
    lowerOptions,
    panel,
    theme,
    themeDefinitions,
    dataBindings,
    dataTransformExecutor,
    signal,
    ...renderOptions
  } = options;
  const preparation = await prepareChartData(
    source,
    { dataBindings, dataTransformExecutor, signal },
    chartProviderContribution,
    lowerOptions,
  );
  const preparedData = await preparation.execute();
  return renderChart(
    embed({
      adapter: { kind: source.namespace, lower: lowerChartInput },
      props: {
        source,
        layout: source.layout,
        theme,
        themeDefinitions,
        panel,
        datasets: {},
        preparedData,
        chartProviderContribution,
        lowerOptions,
      },
    }),
    renderOptions,
  );
};
