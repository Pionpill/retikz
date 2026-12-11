import type { BoundaryDefinition, CoreDependencyProvider } from '@retikz/core';

import {
  capsuleBoundaryDefinition,
  cardinalBoundaryDefinition,
  centerBoundaryDefinition,
  compassBoundaryDefinition,
  horizontalPortsBoundaryDefinition,
  paddedRectBoundaryDefinition,
  roundedRectBoundaryDefinition,
  sidePortsBoundaryDefinition,
  verticalPortsBoundaryDefinition,
} from './definitions';
import {
  capsuleBoundaryProvider,
  cardinalBoundaryProvider,
  centerBoundaryProvider,
  compassBoundaryProvider,
  horizontalPortsBoundaryProvider,
  paddedRectBoundaryProvider,
  roundedRectBoundaryProvider,
  sidePortsBoundaryProvider,
  verticalPortsBoundaryProvider,
} from './providers';

/** Extension 提供的全部可选连接面 Definition */
export const extensionBoundaryDefinitions: ReadonlyArray<BoundaryDefinition> = [
  cardinalBoundaryDefinition,
  horizontalPortsBoundaryDefinition,
  verticalPortsBoundaryDefinition,
  compassBoundaryDefinition,
  capsuleBoundaryDefinition,
  roundedRectBoundaryDefinition,
  sidePortsBoundaryDefinition,
  paddedRectBoundaryDefinition,
  centerBoundaryDefinition,
];

/** Extension 提供的全部连接面 Provider */
export const extensionBoundaryProviders: ReadonlyArray<CoreDependencyProvider> = [
  cardinalBoundaryProvider,
  horizontalPortsBoundaryProvider,
  verticalPortsBoundaryProvider,
  compassBoundaryProvider,
  capsuleBoundaryProvider,
  roundedRectBoundaryProvider,
  sidePortsBoundaryProvider,
  paddedRectBoundaryProvider,
  centerBoundaryProvider,
];
