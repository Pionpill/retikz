// @retikz/plot-react public API barrel.
export { buildPlotIR, buildPlotAuthoring, collectPlotExtensionAuthoring } from './adapter';
export type {
  DatumLabelProps,
  IntervalMarkProps,
  PathMarkProps,
  PlotPathStepProps,
  PlotAxisProps,
  PlotFacetProps,
  PlotLegendProps,
  PlotScaffoldProps,
  PlotScaleProps,
  PlotTrackProps,
  PlotTransformProps,
  PointMarkProps,
} from './components';
export {
  IntervalMark,
  PathMark,
  PlotPathStep,
  PlotAxis,
  PlotFacet,
  PlotLegend,
  PlotScaffold,
  PlotScale,
  PlotTrack,
  PlotTransform,
  PointMark,
} from './components';
export * from './error';
export type { PlotDslProps, PlotIRProps, PlotLineageProps, PlotPanelProps, PlotProps } from './Plot';
export { Plot } from './Plot';
export type { PlotAuthoringResolution, PlotAuthoringResolveOptions } from './plot-runtime';
export { resolvePlotAuthoring, compilePlotLineageFromProps } from './plot-runtime';
export { usePlotThemeDefinitions } from './theme-context';
export type { PlotThemeProviderProps } from './theme-provider';
export { PlotThemeProvider } from './theme-provider';
