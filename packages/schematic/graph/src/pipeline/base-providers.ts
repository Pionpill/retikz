import type { AnyCoreDependencyProvider } from '@retikz/core';
import {
  diamondArrowProvider,
  openDiamondArrowProvider,
  squareArrowProvider,
  straightBarbArrowProvider,
  pathClipProvider,
  ellipticCapsuleShapeProvider,
  hexagonShapeProvider,
} from '@retikz/extension';
import { flexLayoutProvider, gridLayoutProvider } from '@retikz/layout';
import { blockProviders } from '@retikz/standard/block';
import { surfaceProvider } from '@retikz/standard/presentation';

import type { GraphDefinitionOptions } from '../contract';
import { createEntityProvider, entityProvider } from './entity';
import { createGraphProvider, graphProvider } from './graph';
import { groupBodyAllocationProvider, createGroupProvider, groupProvider } from './group';
import { createRelationProvider, relationProvider } from './relation';

const DEFAULT_GRAPH_PROVIDERS: ReadonlyArray<AnyCoreDependencyProvider> = Object.freeze([
  graphProvider,
  entityProvider,
  relationProvider,
  groupProvider,
  groupBodyAllocationProvider,
  ...blockProviders,
  gridLayoutProvider,
  flexLayoutProvider,
  surfaceProvider,
  pathClipProvider,
  hexagonShapeProvider,
  ellipticCapsuleShapeProvider,
  straightBarbArrowProvider,
  squareArrowProvider,
  diamondArrowProvider,
  openDiamondArrowProvider,
]);

/**
 * 创建 Graph 家族的完整 Core 依赖提供者集合（含 Graph 复合组件、布局、外框、形状与箭头）
 *
 * @param options 自定义语义与主题扩展定义；省略时复用共享的内置默认提供者集合
 * @returns 只读的 Core 依赖提供者列表
 */
export const createBaseGraphProviders = (
  options?: GraphDefinitionOptions,
): ReadonlyArray<AnyCoreDependencyProvider> => {
  if (options === undefined) return DEFAULT_GRAPH_PROVIDERS;

  return Object.freeze([
    createGraphProvider(options),
    createEntityProvider(options),
    createRelationProvider(options),
    createGroupProvider(options),
    groupBodyAllocationProvider,
    ...blockProviders,
    gridLayoutProvider,
    flexLayoutProvider,
    surfaceProvider,
    pathClipProvider,
    hexagonShapeProvider,
    ellipticCapsuleShapeProvider,
    straightBarbArrowProvider,
    squareArrowProvider,
    diamondArrowProvider,
    openDiamondArrowProvider,
  ]);
};
