export {
  CompileElementExecutor,
  assembleCompileSubtree,
  assembleCoordinate,
  assembleNode,
  assemblePaths,
  canDrawLiteralPath,
  bindScopeOutputAnimations,
  compileScene,
  createNodeCompileContext,
  createNodeResolveContext,
  createPathCompileContext,
  createPathResolveContext,
  createTreePositionContext,
  emitScopeGroup,
  finalizeSceneCompilation,
  needsScopeEnvelope,
  prepareScopeExecution,
  queuePathChild,
  resolveStructuralAlignmentGuides,
  shouldEmitScopeGroup,
  transformAlignmentGuides,
} from './execution';
export type {
  PendingPathEmission,
  ScopeExecutionSteps,
  SubtreeCompileContext,
  SubtreeCompileRuntime,
  SubtreeCompileState,
  RetainedProbeOutput,
  TreeOutputState,
} from './execution';
export type { CompositeMemoSlot } from './execution/composite';
export * from './provenance';
export {
  NamespaceStack,
  createCompileRuntime,
  createExecutionInvariantError,
  createSharedCompileContext,
  createWorkspaceCompileState,
} from './runtime';
export type {
  CompileContextHost,
  CompileContextLayout,
  CompileContextLimits,
  CompileContextRegistries,
  CompileRuntime,
  NamespaceEntry,
  NamespaceFrameChange,
  SharedCompileContext,
  SharedCompileContextOptions,
  WorkspaceCompileState,
} from './runtime';
export {
  compileWarningOccurrenceOf,
  createCompileChildPath,
  createDuplicateWarning,
  visitDuplicateSiblingKeys,
  formatCompileOccurrence,
  formatCompileWarning,
  importSceneResources,
} from './shared';
export type { CompositeArtifact, CompositeArtifactOf } from './shared';
export * from './types';
