import type { CoreDependencyProvider, ScenePrimitive } from '@retikz/core';
import {
  CenterAnchor,
  boundsConnectionEnvelope,
  contourToPathPrimitive,
  defineShape,
  isDirectionalAnchor,
  rect,
} from '@retikz/core';
import { localToWorld } from '@retikz/math';

import { BuiltinExtensionShapeName } from '../constants';
import type { EllipticCapShapeParams } from './elliptic-cap';
import {
  EllipticCapShapeParamsSchema,
  circumscribeEllipticCaps,
  ellipticCapCommands,
  ellipticCapLocalBoundary,
  scaleEllipticCapParams,
} from './elliptic-cap';

/**
 * 圆柱形状（`cylinder`）的参数类型
 * @description 支持通过 `axis` 指定圆柱主轴方向（`'vertical'` 或 `'horizontal'`），
 * 以及通过 `capDepth` 指定两端半椭圆端盖沿主轴方向的深度（用户单位，为 `0` 时退化为矩形）
 */
export type CylinderShapeParams = EllipticCapShapeParams;

/**
 * 圆柱形状定义（`cylinder`）
 * @description 绘制两端为半椭圆端盖的闭合外轮廓，并在近端端盖（垂直主轴时为顶端，水平主轴时为左端）绘制分隔弧以表现立体盖面。
 * 包裹内容时会沿主轴方向向外增加端盖深度，支持标准八方向外接矩形锚点；当 `capDepth` 为 `0` 时退化为普通矩形
 */
export const cylinderShapeDefinition = defineShape<CylinderShapeParams>({
  name: BuiltinExtensionShapeName.Cylinder,
  paramsSchema: EllipticCapShapeParamsSchema,
  computeCircumscribedGeometry: circumscribeEllipticCaps,
  computeBoundaryPoint: (bounds, toward, params) =>
    localToWorld(bounds, ellipticCapLocalBoundary(bounds, toward, params)),
  resolveAnchor: (bounds, name) => {
    if (name === CenterAnchor.Center) return undefined;
    return isDirectionalAnchor(name) ? rect.anchor(bounds, name) : undefined;
  },
  computeConnectionEnvelope: (bounds, kind) => boundsConnectionEnvelope(bounds, kind),
  *emit(bounds, style, round, params): Iterable<ScenePrimitive> {
    yield contourToPathPrimitive(ellipticCapCommands(bounds, params, round, true), style);
  },
  scaleParams: scaleEllipticCapParams,
});

/** 圆柱形状（`cylinder`）的静态 Core 依赖提供者，用于向 Core 注册 `cylinderShapeDefinition` */
export const cylinderShapeProvider: CoreDependencyProvider = Object.freeze<CoreDependencyProvider>({
  key: { capability: 'shape', name: cylinderShapeDefinition.name },
  makeDefinition: () => cylinderShapeDefinition,
});
