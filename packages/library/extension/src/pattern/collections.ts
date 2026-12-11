import type { CoreDependencyProvider, PatternDefinition } from '@retikz/core';

import {
  bricksPatternDefinition,
  checkerboardPatternDefinition,
  chevronPatternDefinition,
  crossesPatternDefinition,
  honeycombPatternDefinition,
  staggeredDotsPatternDefinition,
  starsPatternDefinition,
  trianglesPatternDefinition,
  wavesPatternDefinition,
} from './definitions';
import {
  bricksPatternProvider,
  checkerboardPatternProvider,
  chevronPatternProvider,
  crossesPatternProvider,
  honeycombPatternProvider,
  staggeredDotsPatternProvider,
  starsPatternProvider,
  trianglesPatternProvider,
  wavesPatternProvider,
} from './providers';

/** Extension 提供的全部可选填充图案 Definition */
export const extensionPatternDefinitions: ReadonlyArray<PatternDefinition> = [
  checkerboardPatternDefinition,
  bricksPatternDefinition,
  staggeredDotsPatternDefinition,
  starsPatternDefinition,
  honeycombPatternDefinition,
  wavesPatternDefinition,
  chevronPatternDefinition,
  trianglesPatternDefinition,
  crossesPatternDefinition,
];

/** Extension 提供的全部填充图案 Provider */
export const extensionPatternProviders: ReadonlyArray<CoreDependencyProvider> = [
  checkerboardPatternProvider,
  bricksPatternProvider,
  staggeredDotsPatternProvider,
  starsPatternProvider,
  honeycombPatternProvider,
  wavesPatternProvider,
  chevronPatternProvider,
  trianglesPatternProvider,
  crossesPatternProvider,
];
