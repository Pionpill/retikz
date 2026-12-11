import type { CoreDependencyProvider, MarkDefinition } from '@retikz/core';
import { ProviderCapability } from '@retikz/core';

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

const markProviderOf = (definition: MarkDefinition): CoreDependencyProvider =>
  Object.freeze({
    key: Object.freeze({ capability: ProviderCapability.Mark, name: definition.name }),
    makeDefinition: () => definition,
  });

/** Oplus 标记的静态 Core provider */
export const oplusMarkProvider = markProviderOf(oplusMarkDefinition);

/** Otimes 标记的静态 Core provider */
export const otimesMarkProvider = markProviderOf(otimesMarkDefinition);

/** Asterisk 标记的静态 Core provider */
export const asteriskMarkProvider = markProviderOf(asteriskMarkDefinition);

/** Dash 标记的静态 Core provider */
export const dashMarkProvider = markProviderOf(dashMarkDefinition);

/** OpenStar 标记的静态 Core provider */
export const openStarMarkProvider = markProviderOf(openStarMarkDefinition);

/** Ticks 标记的静态 Core provider */
export const ticksMarkProvider = markProviderOf(ticksMarkDefinition);

/** Chevrons 标记的静态 Core provider */
export const chevronsMarkProvider = markProviderOf(chevronsMarkDefinition);

/** Triangle 标记的静态 Core provider */
export const triangleMarkProvider = markProviderOf(triangleMarkDefinition);

/** OpenTriangle 标记的静态 Core provider */
export const openTriangleMarkProvider = markProviderOf(openTriangleMarkDefinition);

/** Pentagon 标记的静态 Core provider */
export const pentagonMarkProvider = markProviderOf(pentagonMarkDefinition);

/** OpenPentagon 标记的静态 Core provider */
export const openPentagonMarkProvider = markProviderOf(openPentagonMarkDefinition);

/** HalfCircle 标记的静态 Core provider */
export const halfCircleMarkProvider = markProviderOf(halfCircleMarkDefinition);

/** Bullseye 标记的静态 Core provider */
export const bullseyeMarkProvider = markProviderOf(bullseyeMarkDefinition);

/** BreakMark 标记的静态 Core provider */
export const breakMarkProvider = markProviderOf(breakMarkDefinition);
