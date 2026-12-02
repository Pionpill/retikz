import type { IRPlot } from '@retikz/plot';
import type { PlotBuildOptions, PlotAuthoringContext, PlotExtensionAuthoringResolution } from '@retikz/plot-vanilla';
import { normalizePlotAuthoring, normalizePlotExtensionDeclarations } from '@retikz/plot-vanilla';
import type { ReactNode } from 'react';

import { collectPlotDeclarations } from './collector';

/** 将 React Plot children 收集后交给 Plot Vanilla 归一化 */
export const buildPlotAuthoring = (children: ReactNode, dataRef: string, options: PlotBuildOptions = {}) =>
  normalizePlotAuthoring(collectPlotDeclarations(children), dataRef, options);

/** 仅构造可序列化的 Plot Source，不携带运行时回调 */
export const buildPlotIR = (children: ReactNode, dataRef: string, options: PlotBuildOptions = {}): IRPlot =>
  buildPlotAuthoring(children, dataRef, options).spec;

/** 将 React Chart extension children 收集后交给 Plot Vanilla 归一化 */
export const collectPlotExtensionAuthoring = (
  children: ReactNode,
  context: Omit<PlotAuthoringContext, 'mode'>,
): PlotExtensionAuthoringResolution => normalizePlotExtensionDeclarations(collectPlotDeclarations(children), context);
