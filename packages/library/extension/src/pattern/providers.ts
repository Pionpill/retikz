import type { CoreDependencyProvider, PatternDefinition } from '@retikz/core';
import { ProviderCapability } from '@retikz/core';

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

const patternProviderOf = (definition: PatternDefinition): CoreDependencyProvider =>
  Object.freeze({
    key: Object.freeze({ capability: ProviderCapability.Pattern, name: definition.name }),
    makeDefinition: () => definition,
  });

/** Checkerboard 图案的静态 Core provider */
export const checkerboardPatternProvider = patternProviderOf(checkerboardPatternDefinition);

/** Bricks 图案的静态 Core provider */
export const bricksPatternProvider = patternProviderOf(bricksPatternDefinition);

/** StaggeredDots 图案的静态 Core provider */
export const staggeredDotsPatternProvider = patternProviderOf(staggeredDotsPatternDefinition);

/** Stars 图案的静态 Core provider */
export const starsPatternProvider = patternProviderOf(starsPatternDefinition);

/** Honeycomb 图案的静态 Core provider */
export const honeycombPatternProvider = patternProviderOf(honeycombPatternDefinition);

/** Waves 图案的静态 Core provider */
export const wavesPatternProvider = patternProviderOf(wavesPatternDefinition);

/** Chevron 图案的静态 Core provider */
export const chevronPatternProvider = patternProviderOf(chevronPatternDefinition);

/** Triangles 图案的静态 Core provider */
export const trianglesPatternProvider = patternProviderOf(trianglesPatternDefinition);

/** Crosses 图案的静态 Core provider */
export const crossesPatternProvider = patternProviderOf(crossesPatternDefinition);
