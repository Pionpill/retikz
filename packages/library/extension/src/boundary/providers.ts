import type { BoundaryDefinition, CoreDependencyProvider } from '@retikz/core';
import { ProviderCapability } from '@retikz/core';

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

const boundaryProviderOf = (definition: BoundaryDefinition): CoreDependencyProvider =>
  Object.freeze({
    key: Object.freeze({ capability: ProviderCapability.Boundary, name: definition.name }),
    makeDefinition: () => definition,
  });

/** Cardinal 连接面的静态 Core provider */
export const cardinalBoundaryProvider = boundaryProviderOf(cardinalBoundaryDefinition);

/** HorizontalPorts 连接面的静态 Core provider */
export const horizontalPortsBoundaryProvider = boundaryProviderOf(horizontalPortsBoundaryDefinition);

/** VerticalPorts 连接面的静态 Core provider */
export const verticalPortsBoundaryProvider = boundaryProviderOf(verticalPortsBoundaryDefinition);

/** Compass 连接面的静态 Core provider */
export const compassBoundaryProvider = boundaryProviderOf(compassBoundaryDefinition);

/** Capsule 连接面的静态 Core provider */
export const capsuleBoundaryProvider = boundaryProviderOf(capsuleBoundaryDefinition);

/** RoundedRect 连接面的静态 Core provider */
export const roundedRectBoundaryProvider = boundaryProviderOf(roundedRectBoundaryDefinition);

/** SidePorts 连接面的静态 Core provider */
export const sidePortsBoundaryProvider = boundaryProviderOf(sidePortsBoundaryDefinition);

/** PaddedRect 连接面的静态 Core provider */
export const paddedRectBoundaryProvider = boundaryProviderOf(paddedRectBoundaryDefinition);

/** Center 连接面的静态 Core provider */
export const centerBoundaryProvider = boundaryProviderOf(centerBoundaryDefinition);
