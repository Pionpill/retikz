import type { IRScene, ThemeDefinition } from '@retikz/core';
import type { ExternalDatasets } from '@retikz/data';
import type {
  IRPlot,
  PlotsLoweringOptions,
  PlotHostLineageMetadata,
  PlotLineageOptions,
  PlotLineageRun,
} from '@retikz/plot';
import { preparePlotLineageData, readPreparedPlotLineage } from '@retikz/plot';
import { scene, embed, compileToScene, renderToSvg } from '@retikz/vanilla';

import { plotInputEmbedAdapter } from '../adapter';

/** `renderPlot` 两种返回模式共享的根场景主题选项 */
type PlotRenderThemeOptions = {
  /** 根场景生效的 Core 主题配置 */
  theme?: IRScene['theme'];
  /** 额外的 Core 主题定义列表 */
  themeDefinitions?: ReadonlyArray<ThemeDefinition>;
};

/** `renderPlot` 默认渲染选项；不启用图元血缘时返回 SVG 字符串 */
export type PlotRenderOptions = PlotsLoweringOptions &
  PlotRenderThemeOptions & {
    /** 图元血缘开关；缺省或显式为 `false` 时仅返回 SVG 字符串 */
    lineage?: false;
    /** 宿主元数据仅在血缘模式下可用 */
    hostLineageMetadata?: never;
  };

/** `renderPlot` 图元血缘模式选项 */
export type PlotRenderLineageOptions = PlotsLoweringOptions &
  PlotRenderThemeOptions & {
    /** 图元血缘采集配置；传入对象时返回 SVG 字符串与运行时血缘产物 */
    lineage: PlotLineageOptions;
    /** 宿主侧查询、AI 与权限元数据，透传行为由 `lineage.hostMetadata` 控制 */
    hostLineageMetadata?: PlotHostLineageMetadata;
  };

/** `renderPlot` 图元血缘模式返回值 */
export type PlotRenderLineageResult = {
  /** 渲染得到的 SVG 字符串 */
  svg: string;
  /** 本次渲染产生的运行时图元血缘产物 */
  lineage: PlotLineageRun;
};

/** `renderPlot` 调用签名 */
type PlotRenderer = {
  /**
   * 渲染 Plot 并返回 SVG 字符串与运行时图元血缘产物
   * @param spec Plot 根 IR 节点
   * @param data 按引用名索引的外部行数据集
   * @param options 启用图元血缘的渲染选项
   * @returns 包含 SVG 字符串与图元血缘的结果
   */
  (spec: IRPlot, data: ExternalDatasets, options: PlotRenderLineageOptions): PlotRenderLineageResult;
  /**
   * 渲染 Plot 并返回 SVG 字符串
   * @param spec Plot 根 IR 节点
   * @param data 按引用名索引的外部行数据集
   * @param options 可选的渲染选项
   * @returns 渲染得到的 SVG 字符串
   */
  (spec: IRPlot, data: ExternalDatasets, options?: PlotRenderOptions): string;
};

const isLineageOptions = (options: PlotRenderOptions | PlotRenderLineageOptions): options is PlotRenderLineageOptions =>
  options.lineage !== undefined && options.lineage !== false;

const renderPlotImpl = (
  spec: IRPlot,
  data: ExternalDatasets,
  options: PlotRenderOptions | PlotRenderLineageOptions = {},
): string | PlotRenderLineageResult => {
  // 流式 sink 仅在绘制成功后执行；未配置 sink 时同一份就绪数据同时供编译与血缘读取
  const prepare = () =>
    preparePlotLineageData(spec, data, options, isLineageOptions(options) ? (options.lineage.data ?? {}) : {});
  const prepared = isLineageOptions(options) && options.lineage.data?.sink === undefined ? prepare() : undefined;
  const result = compileToScene(
    scene({
      ...(options.theme === undefined ? {} : { theme: options.theme }),
      children: [
        embed({
          adapter: plotInputEmbedAdapter,
          props: {
            spec,
            lowerOptions: options,
            ...(prepared === undefined ? { datasets: data } : { preparedData: prepared }),
          },
        }),
      ],
    }),
    { compile: { themeDefinitions: options.themeDefinitions } },
  );
  const svg = renderToSvg(result.scene, { output: { width: options.layout?.width, height: options.layout?.height } });
  if (!isLineageOptions(options)) return svg;
  return { svg, lineage: readPreparedPlotLineage(spec, prepared ?? prepare(), options) };
};

/**
 * 将 `IRPlot` 与外部行数据集同步渲染为 SVG 字符串，或在启用血缘时返回 `{ svg, lineage }`
 * @description 可在无 DOM 环境下运行；`layout.width` 与 `layout.height` 同时控制运行时布局与 SVG 输出尺寸
 * @throws 缺少引用的数据集或编译下沉失败时透传对应错误
 */
export const renderPlot = renderPlotImpl as PlotRenderer;
