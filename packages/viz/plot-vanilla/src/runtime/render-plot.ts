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

/** renderPlot 两种返回模式共享的根 Scene Theme 输入 */
type PlotRenderThemeOptions = {
  /** 在根 Scene 的 Core effective Theme 位置生效 */
  theme?: IRScene['theme'];
  /** Core 主题风格定义 */
  themeDefinitions?: ReadonlyArray<ThemeDefinition>;
};

/** renderPlot 的默认选项；不启用图元链路时保持 SVG 字符串返回值 */
export type PlotRenderOptions = PlotsLoweringOptions &
  PlotRenderThemeOptions & {
    /** 图元链路开关；默认关闭，显式 false 时仍返回 SVG 字符串 */
    lineage?: false;
    /** 宿主 metadata 只在链路模式下消费 */
    hostLineageMetadata?: never;
  };

/** renderPlot 的图元链路模式选项 */
export type PlotRenderLineageOptions = PlotsLoweringOptions &
  PlotRenderThemeOptions & {
    /** 图元链路记录配置；传对象时返回 SVG 与 runtime-only 链路产物 */
    lineage: PlotLineageOptions;
    /** 宿主侧查询、AI 与权限 metadata；由 lineage.hostMetadata 独立控制透传 */
    hostLineageMetadata?: PlotHostLineageMetadata;
  };

/** renderPlot 图元链路模式返回值 */
export type PlotRenderLineageResult = {
  /** SSR 渲染得到的 SVG 字符串 */
  svg: string;
  /** runtime-only 图元链路产物，不写入 IRPlot 或 Scene meta */
  lineage: PlotLineageRun;
};

/** renderPlot 调用签名 */
type PlotRenderer = {
  (spec: IRPlot, data: ExternalDatasets, options: PlotRenderLineageOptions): PlotRenderLineageResult;
  (spec: IRPlot, data: ExternalDatasets, options?: PlotRenderOptions): string;
};

const isLineageOptions = (options: PlotRenderOptions | PlotRenderLineageOptions): options is PlotRenderLineageOptions =>
  options.lineage !== undefined && options.lineage !== false;

const renderPlotImpl = (
  spec: IRPlot,
  data: ExternalDatasets,
  options: PlotRenderOptions | PlotRenderLineageOptions = {},
): string | PlotRenderLineageResult => {
  // 流式 sink 只在绘制成功后执行；没有 sink 的同一份就绪数据同时供编译与结果读取。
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
 * 把 IRPlot 与外部数据渲染为 SVG 字符串或带 lineage 的 runtime 结果
 * @description 该入口不依赖 DOM；直接用已类型化的 IRPlot 与外部 datasets 下沉并渲染。`layout.width` / `layout.height` 提供运行时尺寸与 SVG 输出尺寸；传入 lineage 配置时返回 `{ svg, lineage }`，否则返回 SVG 字符串
 * @throws 缺少引用的数据集或 lowering 失败时透传对应错误
 */
export const renderPlot = renderPlotImpl as PlotRenderer;
