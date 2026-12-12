import type { CoreDependencyProvider, ShapeDefinition } from '@retikz/core';

import {
  contourShapeDefinition,
  contourShapeProvider,
  crossShapeDefinition,
  crossShapeProvider,
  cylinderShapeDefinition,
  cylinderShapeProvider,
  ellipticCapsuleShapeDefinition,
  ellipticCapsuleShapeProvider,
  hexagonShapeDefinition,
  hexagonShapeProvider,
  parallelogramShapeDefinition,
  parallelogramShapeProvider,
  sectorShapeDefinition,
  sectorShapeProvider,
  starShapeDefinition,
  starShapeProvider,
  trapezoidShapeDefinition,
  trapezoidShapeProvider,
} from './definitions';

/**
 * `@retikz/extension` 提供的全部可选节点形状定义集合
 * @description 包含自定义轮廓、十字、扇区、星形、梯形、平行四边形、长六边形、圆柱形与椭圆端胶囊形，
 * 可批量注册到 Core 的形状注册表中
 */
export const extensionShapeDefinitions: ReadonlyArray<ShapeDefinition> = [
  contourShapeDefinition,
  crossShapeDefinition,
  sectorShapeDefinition,
  starShapeDefinition,
  trapezoidShapeDefinition,
  parallelogramShapeDefinition,
  hexagonShapeDefinition,
  cylinderShapeDefinition,
  ellipticCapsuleShapeDefinition,
];

/**
 * `@retikz/extension` 提供的全部可选节点形状静态依赖提供者集合
 * @description 与 `extensionShapeDefinitions` 一一对应，用于向 Core 依赖容器批量注入节点形状能力
 */
export const extensionShapeProviders: ReadonlyArray<CoreDependencyProvider> = [
  contourShapeProvider,
  crossShapeProvider,
  sectorShapeProvider,
  starShapeProvider,
  trapezoidShapeProvider,
  parallelogramShapeProvider,
  hexagonShapeProvider,
  cylinderShapeProvider,
  ellipticCapsuleShapeProvider,
];
