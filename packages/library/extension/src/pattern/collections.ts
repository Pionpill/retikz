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

/** 扩展包内置的全部填充图案定义集合，可直接注册到 Core 图案注册表 */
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

/** 扩展包内置的全部填充图案依赖提供者集合，用于向 Core 编译上下文批量注册图案能力 */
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
