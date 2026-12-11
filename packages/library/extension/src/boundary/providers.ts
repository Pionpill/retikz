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

/**
 * 将连接面定义包装为不可变的 Core 依赖提供者
 *
 * @param definition 待注册的连接面定义
 * @returns 对应连接面能力的依赖提供者
 */
const boundaryProviderOf = (definition: BoundaryDefinition): CoreDependencyProvider =>
  Object.freeze({
    key: Object.freeze({ capability: ProviderCapability.Boundary, name: definition.name }),
    makeDefinition: () => definition,
  });

/** 用于向 Core 注入四向主轴端口连接面（`cardinal`）的依赖提供者 */
export const cardinalBoundaryProvider = boundaryProviderOf(cardinalBoundaryDefinition);

/** 用于向 Core 注入左右双端口连接面（`horizontalPorts`）的依赖提供者 */
export const horizontalPortsBoundaryProvider = boundaryProviderOf(horizontalPortsBoundaryDefinition);

/** 用于向 Core 注入上下双端口连接面（`verticalPorts`）的依赖提供者 */
export const verticalPortsBoundaryProvider = boundaryProviderOf(verticalPortsBoundaryDefinition);

/** 用于向 Core 注入八向罗盘端口连接面（`compass`）的依赖提供者 */
export const compassBoundaryProvider = boundaryProviderOf(compassBoundaryDefinition);

/** 用于向 Core 注入胶囊外包络连接面（`capsule`）的依赖提供者 */
export const capsuleBoundaryProvider = boundaryProviderOf(capsuleBoundaryDefinition);

/** 用于向 Core 注入圆角矩形连接面（`roundedRect`）的依赖提供者 */
export const roundedRectBoundaryProvider = boundaryProviderOf(roundedRectBoundaryDefinition);

/** 用于向 Core 注入多槽位端口连接面（`sidePorts`）的依赖提供者 */
export const sidePortsBoundaryProvider = boundaryProviderOf(sidePortsBoundaryDefinition);

/** 用于向 Core 注入四向独立边距矩形连接面（`paddedRect`）的依赖提供者 */
export const paddedRectBoundaryProvider = boundaryProviderOf(paddedRectBoundaryDefinition);

/** 用于向 Core 注入中心点连接面（`center`）的依赖提供者 */
export const centerBoundaryProvider = boundaryProviderOf(centerBoundaryDefinition);
