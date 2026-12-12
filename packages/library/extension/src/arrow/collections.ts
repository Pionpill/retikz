import type { ArrowDefinition, CoreDependencyProvider } from '@retikz/core';

import {
  barArrowDefinition,
  barArrowProvider,
  crowFootArrowDefinition,
  crowFootArrowProvider,
  diamondArrowDefinition,
  diamondArrowProvider,
  kiteArrowDefinition,
  kiteArrowProvider,
  openDiamondArrowDefinition,
  openDiamondArrowProvider,
  openKiteArrowDefinition,
  openKiteArrowProvider,
  openSquareArrowDefinition,
  openSquareArrowProvider,
  squareArrowDefinition,
  squareArrowProvider,
  straightBarbArrowDefinition,
  straightBarbArrowProvider,
} from './definitions';

/**
 * `@retikz/extension` 提供的全部可选箭头定义集合
 * @description 包含菱形、空心菱形、垂直阻断线、三叉、直线倒钩、风筝形、空心风筝形、方形与空心方形箭头，
 * 可批量注册到 Core 的箭头注册表中
 */
export const extensionArrowDefinitions: ReadonlyArray<ArrowDefinition> = [
  diamondArrowDefinition,
  openDiamondArrowDefinition,
  barArrowDefinition,
  crowFootArrowDefinition,
  straightBarbArrowDefinition,
  kiteArrowDefinition,
  openKiteArrowDefinition,
  squareArrowDefinition,
  openSquareArrowDefinition,
];

/**
 * `@retikz/extension` 提供的全部可选箭头静态依赖提供者集合
 * @description 与 `extensionArrowDefinitions` 一一对应，用于向 Core 依赖容器批量注入箭头能力
 */
export const extensionArrowProviders: ReadonlyArray<CoreDependencyProvider> = [
  diamondArrowProvider,
  openDiamondArrowProvider,
  barArrowProvider,
  crowFootArrowProvider,
  straightBarbArrowProvider,
  kiteArrowProvider,
  openKiteArrowProvider,
  squareArrowProvider,
  openSquareArrowProvider,
];
