import type { IRPlot } from '@retikz/plot';
import { PLOT_NAMESPACE, PlotComposite } from '@retikz/plot';

import { RetikzPlotVanillaError } from '../../error';
import type {
  PlotBuildOptions,
  PlotAuthoringContext,
  PlotAuthoringRuntime,
  PlotDeclarationCollection,
  PlotMemberFragment,
} from './contracts';
import { normalizePlotDeclarations } from './normalize';

export type {
  PlotBuildOptions,
  InputPlotCoordinate,
  MarkTransformShortcutContext,
  MarkTransformShortcutDefinition,
  LabelResolverByField,
} from './contracts';

/** 图表扩展中 Plot 所属声明的归一化结果 */
export type PlotExtensionAuthoringResolution = Readonly<{
  /** 可 JSON 序列化的绘图成员片段 */
  fragment: PlotMemberFragment;
  /** 不写入 IR 的运行时附属配置 */
  runtime: PlotAuthoringRuntime;
}>;

/**
 * 将图表扩展中收集到的 Plot 声明交由 Plot 归一化流程处理
 * @description 保留来源路径、冲突诊断与运行时标签解析器
 * @param collection 收集器产出的 Plot 声明与运行时数据源
 * @param context 宿主上下文（不含 `mode`，固定以 `chart-extension` 模式运行）
 * @returns 归一化后的成员片段与运行时附属对象
 * @throws {RetikzPlotVanillaError} 存在不可序列化声明、不受支持的子节点或重复来源冲突时抛出
 */
export const normalizePlotExtensionDeclarations = (
  collection: PlotDeclarationCollection,
  context: Omit<PlotAuthoringContext, 'mode'>,
): PlotExtensionAuthoringResolution => {
  return normalizePlotDeclarations(collection, { ...context, mode: 'chart-extension' });
};

/**
 * 将收集到的 Plot 声明集合组装为完整的 `IRPlot` 与运行时附属配置
 * @param collection 收集器产出的 Plot 声明与运行时数据源
 * @param dataRef 根数据集引用名
 * @param options 根级坐标系、数据模型、变换与主题覆盖等装配选项
 * @returns 包含规范 `IRPlot` 与运行时附属配置的结果对象
 * @throws {RetikzPlotVanillaError} 归一化结果缺少必要成员或未解析出坐标系/组合布局时抛出
 */
export const normalizePlotAuthoring = (
  collection: PlotDeclarationCollection,
  dataRef: string,
  options: PlotBuildOptions = {},
): Readonly<{ spec: IRPlot; runtime: PlotAuthoringRuntime }> => {
  const data = options.model ? { reference: dataRef, model: options.model } : { reference: dataRef };
  const plotRootContext = {
    data,
    ...(options.model === undefined ? {} : { model: options.model }),
    ...(options.coordinate === undefined
      ? {}
      : { coordinate: { value: options.coordinate, path: ['options', 'coordinate'] } }),
    ...(options.composition === undefined
      ? {}
      : { composition: { value: options.composition, path: ['options', 'composition'] } }),
    ...(options.transforms === undefined ? {} : { dataTransforms: options.transforms }),
    ...(options.markTransformShortcuts === undefined ? {} : { markTransformShortcuts: options.markTransformShortcuts }),
    ...(options.deferPositionScaleInference === undefined
      ? {}
      : { deferPositionScaleInference: options.deferPositionScaleInference }),
    mode: 'plot-root' as const,
  };
  const { fragment, runtime } = normalizePlotDeclarations(collection, plotRootContext);
  const { composition, coordinate, guides, marks, scales, transform } = fragment;
  if (scales === undefined || marks === undefined || guides === undefined) {
    throw new RetikzPlotVanillaError(
      'normalizePlotAuthoring: plot-root normalization must provide scales, marks, and guides',
    );
  }

  const coordinateRoot =
    composition !== undefined
      ? { composition }
      : coordinate !== undefined
        ? { coordinate }
        : (() => {
            throw new RetikzPlotVanillaError(
              'normalizePlotAuthoring: plot-root normalization must provide coordinate or composition',
            );
          })();
  const spec = {
    namespace: PLOT_NAMESPACE,
    type: PlotComposite.Plot,
    ...(options.id === undefined ? {} : { id: options.id }),
    data,
    ...(options.dataExecution === undefined ? {} : { dataExecution: options.dataExecution }),
    ...(transform === undefined ? {} : { transform }),
    scales,
    ...coordinateRoot,
    marks,
    guides,
    ...(options.defaultPlot === undefined ? {} : { defaultPlot: options.defaultPlot }),
    ...(options.plotRules === undefined ? {} : { plotRules: options.plotRules }),
    ...(options.width === undefined ? {} : { width: options.width }),
    ...(options.height === undefined ? {} : { height: options.height }),
  } satisfies IRPlot;
  return { spec, runtime };
};
