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
 * 椭圆端胶囊形状（`ellipticCapsule`）的参数类型
 * @description 支持通过 `axis` 指定胶囊主轴方向（`'vertical'` 或 `'horizontal'`），
 * 以及通过 `capDepth` 指定两端半椭圆端盖沿主轴方向的深度（用户单位，为 `0` 时退化为矩形）
 */
export type EllipticCapsuleShapeParams = EllipticCapShapeParams;

/**
 * 椭圆端胶囊形状定义（`ellipticCapsule`）
 * @description 由两段直线主体与两段半椭圆端盖平滑连接而成的闭合外轮廓，适用于胶囊标签与起止节点等扁平造型。
 * 包裹内容时会沿主轴方向向外增加端盖深度，支持标准八方向外接矩形锚点；当 `capDepth` 为 `0` 时退化为普通矩形
 */
export const ellipticCapsuleShapeDefinition = defineShape<EllipticCapsuleShapeParams>({
  name: BuiltinExtensionShapeName.EllipticCapsule,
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
    yield contourToPathPrimitive(ellipticCapCommands(bounds, params, round, false), style);
  },
  scaleParams: scaleEllipticCapParams,
});

/** 椭圆端胶囊形状（`ellipticCapsule`）的静态 Core 依赖提供者，用于向 Core 注册 `ellipticCapsuleShapeDefinition` */
export const ellipticCapsuleShapeProvider: CoreDependencyProvider = Object.freeze<CoreDependencyProvider>({
  key: { capability: 'shape', name: ellipticCapsuleShapeDefinition.name },
  makeDefinition: () => ellipticCapsuleShapeDefinition,
});
