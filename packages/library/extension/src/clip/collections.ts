import type { ClipDefinition, CoreDependencyProvider } from '@retikz/core';

import {
  circleClipDefinition,
  compoundClipDefinition,
  ellipseClipDefinition,
  pathClipDefinition,
  polygonClipDefinition,
} from './definitions';
import {
  circleClipProvider,
  compoundClipProvider,
  ellipseClipProvider,
  pathClipProvider,
  polygonClipProvider,
} from './providers';

/** 扩展包内置的全部裁剪区域定义集合，可直接注册到 Core 裁剪注册表 */
export const extensionClipDefinitions: ReadonlyArray<ClipDefinition> = [
  circleClipDefinition,
  ellipseClipDefinition,
  polygonClipDefinition,
  pathClipDefinition,
  compoundClipDefinition,
];

/** 扩展包内置的全部裁剪区域依赖提供者集合，用于向 Core 编译上下文批量注册裁剪能力 */
export const extensionClipProviders: ReadonlyArray<CoreDependencyProvider> = [
  circleClipProvider,
  ellipseClipProvider,
  polygonClipProvider,
  pathClipProvider,
  compoundClipProvider,
];
