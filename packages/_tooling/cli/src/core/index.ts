export { isRetikzCliError, RetikzCliError, RetikzCliErrorCode } from './error.js';
export type { Diagnostic, RetikzCliErrorDetails, RetikzCliErrorOptions } from './error.js';
export { describeSchema } from './registry.js';
export type {
  SchemaCatalogEntry,
  SchemaCatalogResult,
  SchemaDescriptionResult,
  SchemaDetailResult,
  SchemaPackageSummary,
  SchemaPackagesResult,
} from './registry.js';
export { prepareDiagram } from './prepare.js';
export type { PreparedDiagram } from './prepare.js';
export { renderPng, renderPrepared, renderSvg } from './render.js';
export type { PngOptions, RenderedPng, RenderedSvg } from './render.js';
export type { TextMeasurerKind } from './text-measure.js';
