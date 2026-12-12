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

/** 扩展包内置的全部连接面定义集合，可直接注册到 Core 连接面注册表 */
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

/** 扩展包内置的全部连接面依赖提供者集合，用于向 Core 编译上下文批量注册连接面能力 */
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
