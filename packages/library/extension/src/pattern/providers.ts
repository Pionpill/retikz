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

/**
 * 将填充图案定义包装为不可变的 Core 依赖提供者
 *
 * @param definition 待注册的填充图案定义
 * @returns 对应图案能力的依赖提供者
 */
const patternProviderOf = (definition: PatternDefinition): CoreDependencyProvider =>
  Object.freeze({
    key: Object.freeze({ capability: ProviderCapability.Pattern, name: definition.name }),
    makeDefinition: () => definition,
  });

/** 用于向 Core 注入棋盘格填充图案（`checkerboard`）的依赖提供者 */
export const checkerboardPatternProvider = patternProviderOf(checkerboardPatternDefinition);

/** 用于向 Core 注入错行砌砖填充图案（`bricks`）的依赖提供者 */
export const bricksPatternProvider = patternProviderOf(bricksPatternDefinition);

/** 用于向 Core 注入 45 度错位点阵填充图案（`staggeredDots`）的依赖提供者 */
export const staggeredDotsPatternProvider = patternProviderOf(staggeredDotsPatternDefinition);

/** 用于向 Core 注入五角星平铺填充图案（`stars`）的依赖提供者 */
export const starsPatternProvider = patternProviderOf(starsPatternDefinition);

/** 用于向 Core 注入蜂窝六边形网格填充图案（`honeycomb`）的依赖提供者 */
export const honeycombPatternProvider = patternProviderOf(honeycombPatternDefinition);

/** 用于向 Core 注入连续波浪纹填充图案（`waves`）的依赖提供者 */
export const wavesPatternProvider = patternProviderOf(wavesPatternDefinition);

/** 用于向 Core 注入人字折线纹填充图案（`chevron`）的依赖提供者 */
export const chevronPatternProvider = patternProviderOf(chevronPatternDefinition);

/** 用于向 Core 注入三角网格填充图案（`triangles`）的依赖提供者 */
export const trianglesPatternProvider = patternProviderOf(trianglesPatternDefinition);

/** 用于向 Core 注入十字平铺填充图案（`crosses`）的依赖提供者 */
export const crossesPatternProvider = patternProviderOf(crossesPatternDefinition);
