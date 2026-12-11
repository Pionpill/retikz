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

/**
 * 将路径标记定义包装为不可变的 Core 依赖提供者
 *
 * @param definition 待注册的路径标记定义
 * @returns 对应路径标记能力的依赖提供者
 */
const markProviderOf = (definition: MarkDefinition): CoreDependencyProvider =>
  Object.freeze({
    key: Object.freeze({ capability: ProviderCapability.Mark, name: definition.name }),
    makeDefinition: () => definition,
  });

/** 用于向 Core 注入圆内加号标记（`oplus`）的依赖提供者 */
export const oplusMarkProvider = markProviderOf(oplusMarkDefinition);

/** 用于向 Core 注入圆内叉号标记（`otimes`）的依赖提供者 */
export const otimesMarkProvider = markProviderOf(otimesMarkDefinition);

/** 用于向 Core 注入辐射米字星标记（`asterisk`）的依赖提供者 */
export const asteriskMarkProvider = markProviderOf(asteriskMarkDefinition);

/** 用于向 Core 注入水平短横标记（`dash`）的依赖提供者 */
export const dashMarkProvider = markProviderOf(dashMarkDefinition);

/** 用于向 Core 注入空心五角星标记（`openStar`）的依赖提供者 */
export const openStarMarkProvider = markProviderOf(openStarMarkDefinition);

/** 用于向 Core 注入平行刻度线标记（`ticks`）的依赖提供者 */
export const ticksMarkProvider = markProviderOf(ticksMarkDefinition);

/** 用于向 Core 注入多重折角标记（`chevrons`）的依赖提供者 */
export const chevronsMarkProvider = markProviderOf(chevronsMarkDefinition);

/** 用于向 Core 注入实心正三角形标记（`triangle`）的依赖提供者 */
export const triangleMarkProvider = markProviderOf(triangleMarkDefinition);

/** 用于向 Core 注入空心正三角形标记（`openTriangle`）的依赖提供者 */
export const openTriangleMarkProvider = markProviderOf(openTriangleMarkDefinition);

/** 用于向 Core 注入实心正五边形标记（`pentagon`）的依赖提供者 */
export const pentagonMarkProvider = markProviderOf(pentagonMarkDefinition);

/** 用于向 Core 注入空心正五边形标记（`openPentagon`）的依赖提供者 */
export const openPentagonMarkProvider = markProviderOf(openPentagonMarkDefinition);

/** 用于向 Core 注入半填充圆标记（`halfCircle`）的依赖提供者 */
export const halfCircleMarkProvider = markProviderOf(halfCircleMarkDefinition);

/** 用于向 Core 注入靶点标记（`bullseye`）的依赖提供者 */
export const bullseyeMarkProvider = markProviderOf(bullseyeMarkDefinition);

/** 用于向 Core 注入路径断口标记（`breakMark`）的依赖提供者 */
export const breakMarkProvider = markProviderOf(breakMarkDefinition);
