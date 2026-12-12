import type { IRPlot } from '@retikz/plot';
import type { PlotBuildOptions, PlotAuthoringContext, PlotExtensionAuthoringResolution } from '@retikz/plot-vanilla';
import { normalizePlotAuthoring, normalizePlotExtensionDeclarations } from '@retikz/plot-vanilla';
import type { ReactNode } from 'react';

import { collectPlotDeclarations } from './collector';

/**
 * 收集 React `<Plot>` 子声明并归一化为完整的 `IRPlot` 与运行时附属配置
 * @param children `<Plot>` 下的 React 子节点
 * @param dataRef 根数据集引用名
 * @param options 根级坐标系、数据模型、变换与主题覆盖等装配选项
 * @returns 包含规范 `IRPlot` 与运行时附属配置的结果对象
 */
export const buildPlotAuthoring = (children: ReactNode, dataRef: string, options: PlotBuildOptions = {}) =>
  normalizePlotAuthoring(collectPlotDeclarations(children), dataRef, options);

/**
 * 收集 React `<Plot>` 子声明并返回可序列化的 `IRPlot` 规范
 * @param children `<Plot>` 下的 React 子节点
 * @param dataRef 根数据集引用名
 * @param options 根级坐标系、数据模型、变换与主题覆盖等装配选项
 * @returns 归一化后的 `IRPlot`
 */
export const buildPlotIR = (children: ReactNode, dataRef: string, options: PlotBuildOptions = {}): IRPlot =>
  buildPlotAuthoring(children, dataRef, options).spec;

/**
 * 收集图表扩展中的 React Plot 子声明并交由归一化流程解析
 * @param children 图表扩展传入的 React 子节点
 * @param context 宿主上下文（不含 `mode`，固定以 `chart-extension` 模式运行）
 * @returns 归一化后的成员片段与运行时附属对象
 */
export const collectPlotExtensionAuthoring = (
  children: ReactNode,
  context: Omit<PlotAuthoringContext, 'mode'>,
): PlotExtensionAuthoringResolution => normalizePlotExtensionDeclarations(collectPlotDeclarations(children), context);
