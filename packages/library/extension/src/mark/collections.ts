import type { CoreDependencyProvider, MarkDefinition } from '@retikz/core';

import {
  asteriskMarkDefinition,
  breakMarkDefinition,
  bullseyeMarkDefinition,
  chevronsMarkDefinition,
  dashMarkDefinition,
  halfCircleMarkDefinition,
  openPentagonMarkDefinition,
  openStarMarkDefinition,
  openTriangleMarkDefinition,
  oplusMarkDefinition,
  otimesMarkDefinition,
  pentagonMarkDefinition,
  ticksMarkDefinition,
  triangleMarkDefinition,
} from './definitions';
import {
  asteriskMarkProvider,
  breakMarkProvider,
  bullseyeMarkProvider,
  chevronsMarkProvider,
  dashMarkProvider,
  halfCircleMarkProvider,
  openPentagonMarkProvider,
  openStarMarkProvider,
  openTriangleMarkProvider,
  oplusMarkProvider,
  otimesMarkProvider,
  pentagonMarkProvider,
  ticksMarkProvider,
  triangleMarkProvider,
} from './providers';

/** Extension 提供的全部可选路径标记 Definition */
export const extensionMarkDefinitions: ReadonlyArray<MarkDefinition> = [
  oplusMarkDefinition,
  otimesMarkDefinition,
  asteriskMarkDefinition,
  dashMarkDefinition,
  openStarMarkDefinition,
  ticksMarkDefinition,
  chevronsMarkDefinition,
  triangleMarkDefinition,
  openTriangleMarkDefinition,
  pentagonMarkDefinition,
  openPentagonMarkDefinition,
  halfCircleMarkDefinition,
  bullseyeMarkDefinition,
  breakMarkDefinition,
];

/** Extension 提供的全部路径标记 Provider */
export const extensionMarkProviders: ReadonlyArray<CoreDependencyProvider> = [
  oplusMarkProvider,
  otimesMarkProvider,
  asteriskMarkProvider,
  dashMarkProvider,
  openStarMarkProvider,
  ticksMarkProvider,
  chevronsMarkProvider,
  triangleMarkProvider,
  openTriangleMarkProvider,
  pentagonMarkProvider,
  openPentagonMarkProvider,
  halfCircleMarkProvider,
  bullseyeMarkProvider,
  breakMarkProvider,
];
