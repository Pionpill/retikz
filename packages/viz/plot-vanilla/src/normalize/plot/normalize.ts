import type { IRPlot } from '@retikz/plot';
import { PLOT_NAMESPACE, PlotComposite } from '@retikz/plot';

import { RetikzPlotVanillaError } from '../../error';
import { normalizePlotBindings } from './bindings';
import { assertChartExtensionCollection, normalizeChartExtension } from './chart-extension';
import type {
  PlotDeclarationNormalizationState,
  PlotAuthoringContext,
  PlotAuthoringRuntime,
  PlotDeclarationCollection,
  PlotMemberFragment,
} from './contracts';
import type { InputPlot, InputPlotMark } from './input';
import { applyDeclaration } from './member-normalizer';
import { normalizePlotRoot } from './plot-root';

/**
 * 将 Plot 编写输入归一化为规范 `IRPlot`
 * @template TMark 输入中包含的图元类型
 * @param input Plot 编写输入
 * @returns 归一化后的 `IRPlot`
 * @throws {RetikzPlotVanillaError} 绑定简写冲突或未提供任何坐标系/组合布局来源时抛出
 */
export const normalizePlot = <TMark extends InputPlotMark>(input: InputPlot<TMark>): IRPlot => {
  const { marks, guides = [], facets = [], scaffolds = [], coordinate, composition, ...base } = input;
  const normalized = normalizePlotBindings({
    marks,
    guides,
    scales: base.scales,
    coordinate,
    composition,
    facets,
    scaffolds,
  });

  if (normalized.coordinate === undefined && normalized.composition === undefined) {
    throw new RetikzPlotVanillaError(
      'Plot requires a coordinate, a composition, or an authoring shorthand that defines one',
    );
  }
  return {
    namespace: PLOT_NAMESPACE,
    type: PlotComposite.Plot,
    ...base,
    scales: normalized.scales,
    ...(normalized.composition === undefined ? {} : { composition: normalized.composition }),
    ...(normalized.coordinate === undefined ? {} : { coordinate: normalized.coordinate }),
    marks: normalized.marks,
    guides: normalized.guides,
  };
};

/**
 * 将收集到的 Plot 声明集合归一化为可序列化成员片段与运行时附属对象
 * @param collection 收集器产出的声明与运行时数据源
 * @param context 宿主归一化上下文
 * @returns 包含成员片段与运行时附属对象的结果
 * @throws {RetikzPlotVanillaError} 声明冲突、非法扩展子节点或 `resolveLabel` 缺少图元 ID 时抛出
 */
export const normalizePlotDeclarations = (
  collection: PlotDeclarationCollection,
  context: PlotAuthoringContext,
): { fragment: PlotMemberFragment; runtime: PlotAuthoringRuntime } => {
  const collected: PlotDeclarationNormalizationState = {
    marks: [],
    guides: [],
    facets: [],
    scaffolds: [],
    transforms: [],
    shortcutTransforms: [],
    scales: [],
    resolveLabels: {},
    colored: false,
    colorFields: [],
    hasBar: false,
    hasRect: false,
    hasHorizontalBar: false,
    hasSector: false,
    hasClosedLine: false,
  };
  if (context.mode === 'chart-extension') assertChartExtensionCollection(collection, context);

  for (const declaration of collection.declarations) {
    if (declaration.kind === 'unsupported') continue;
    applyDeclaration(declaration, collected);
  }

  for (const source of collection.runtimeSources) {
    if (source.markId === undefined) {
      throw new RetikzPlotVanillaError(
        'buildPlotIR: resolveLabel needs a mark id to be injected at runtime; set the mark id prop',
      );
    }

    collected.resolveLabels[source.markId] = source.resolveLabel;
  }

  if (context.mode === 'chart-extension') {
    return normalizeChartExtension(collection, context, collected);
  }

  return normalizePlotRoot(context, collected);
};
