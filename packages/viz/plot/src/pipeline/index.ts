export type { PlotProviderParams } from './expand/composite';
export { plotProviderKey, createPlotProvider, createPlotProviderContribution } from './expand/composite';
export { createPlotCompositeDefinitions } from './expand/lower';
export { preparePlotData } from './expand/preparation';
export type { PlotsLoweringOptions, PlotDefinitions, PlotImplementations, PlotLayoutOverrides } from './expand/types';
export type { PlotLineageLowerOptions } from './lineage';
export { createPlotLineageLocator, lowerPlotWithLineage, readPreparedPlotLineage } from './lineage';
export { createPlotLocator } from './locator';

export type { PlotCompileEnvironment, PlotStandaloneOptions } from './expand/standalone';
export { preparePlotLineageData } from './expand/data-scopes';
