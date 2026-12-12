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

/** 扩展包内置的全部路径标记定义集合，可直接注册到 Core 标记注册表 */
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

/** 扩展包内置的全部路径标记依赖提供者集合，用于向 Core 编译上下文批量注册路径标记能力 */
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
