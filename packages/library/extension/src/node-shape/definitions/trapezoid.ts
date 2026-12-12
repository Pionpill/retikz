import type { CoreDependencyProvider, Side } from '@retikz/core';
import { defineShape, sideValues } from '@retikz/core';
import { NonNegativeNumberSchema, PositiveNumberSchema } from '@retikz/foundation';
import type { Position } from '@retikz/math';
import type { infer as ZodInfer } from 'zod';
import { enum as zodEnum, strictObject } from 'zod';

import { BuiltinExtensionShapeName } from '../constants';
import {
  circumscribeRoundedPolygon,
  emitPolygon,
  polygonAnchor,
  polygonBoundaryPoint,
  polygonConnectionEnvelope,
} from './polygon';

const TrapezoidShapeParamsSchema = strictObject({
  /**
   * 较短一侧所在的方位（`'top'`、`'right'`、`'bottom'` 或 `'left'`）
   * @default 'top'
   */
  shortSide: zodEnum(sideValues).optional().describe('Side shorter than its opposite side; defaults to top.'),
  /**
   * 短边长度与对边长度之比，取值范围为大于 0 且不超过 1，为 `1` 时退化为矩形
   * @default 0.72
   */
  shortSideRatio: PositiveNumberSchema.max(1).optional().describe('Short-side length divided by opposite-side length.'),
  /** 所有拐角的统一圆角半径（用户单位），省略或为 `0` 时保持尖角 */
  cornerRadius: NonNegativeNumberSchema.optional().describe('Uniform corner radius in user units.'),
});

/**
 * 梯形（`trapezoid`）的参数类型
 * @description 支持通过 `shortSide` 指定短边方位、通过 `shortSideRatio` 指定短边与对边的长度比例，以及通过 `cornerRadius` 指定统一拐角圆角半径
 */
export type TrapezoidShapeParams = ZodInfer<typeof TrapezoidShapeParamsSchema>;

const shortSideOf = (params: TrapezoidShapeParams): Side => params.shortSide ?? 'top';

const shortSideRatioOf = (params: TrapezoidShapeParams): number => params.shortSideRatio ?? 0.72;

/**
 * 构造根据最终外接矩形半轴生成梯形局部顶点的函数
 * @param params 梯形参数
 * @returns 接收最终半宽与半高并返回 4 个顺时针局部顶点的函数
 */
const trapezoidVertices =
  (params: TrapezoidShapeParams) =>
  (halfWidth: number, halfHeight: number): Array<Position> => {
    const ratio = shortSideRatioOf(params);

    switch (shortSideOf(params)) {
      case 'top':
        return [
          [-halfWidth * ratio, -halfHeight],
          [halfWidth * ratio, -halfHeight],
          [halfWidth, halfHeight],
          [-halfWidth, halfHeight],
        ];
      case 'right':
        return [
          [-halfWidth, -halfHeight],
          [halfWidth, -halfHeight * ratio],
          [halfWidth, halfHeight * ratio],
          [-halfWidth, halfHeight],
        ];
      case 'bottom':
        return [
          [-halfWidth, -halfHeight],
          [halfWidth, -halfHeight],
          [halfWidth * ratio, halfHeight],
          [-halfWidth * ratio, halfHeight],
        ];
      case 'left':
        return [
          [-halfWidth, -halfHeight * ratio],
          [halfWidth, -halfHeight],
          [halfWidth, halfHeight],
          [-halfWidth, halfHeight * ratio],
        ];
    }
  };

/**
 * 梯形定义（`trapezoid`）
 * @description 绘制一组对边平行、另一组对边对称收窄的闭合等腰梯形轮廓，支持将四侧任意一边设为短边。
 * 包裹内容时会按短长边比例沿短边所在轴向外扩张外接尺寸，并在设置圆角时自动扩展以完整容纳内容区域，支持标准八方向外接矩形锚点
 */
export const trapezoidShapeDefinition = defineShape<TrapezoidShapeParams>({
  name: BuiltinExtensionShapeName.Trapezoid,
  paramsSchema: TrapezoidShapeParamsSchema,
  computeCircumscribedGeometry: (innerHalfWidth, innerHalfHeight, params) => {
    const ratio = shortSideRatioOf(params);
    const sharp =
      shortSideOf(params) === 'top' || shortSideOf(params) === 'bottom'
        ? { halfWidth: innerHalfWidth / ratio, halfHeight: innerHalfHeight }
        : { halfWidth: innerHalfWidth, halfHeight: innerHalfHeight / ratio };

    return circumscribeRoundedPolygon(
      BuiltinExtensionShapeName.Trapezoid,
      innerHalfWidth,
      innerHalfHeight,
      sharp,
      params.cornerRadius,
      trapezoidVertices(params),
    );
  },
  computeBoundaryPoint: (bounds, toward, params) =>
    polygonBoundaryPoint(bounds, toward, params.cornerRadius, trapezoidVertices(params)),
  resolveAnchor: polygonAnchor,
  computeConnectionEnvelope: (bounds, kind, params) =>
    polygonConnectionEnvelope(bounds, kind, trapezoidVertices(params)),
  emit: (bounds, style, round, params) =>
    emitPolygon(bounds, style, round, params.cornerRadius, trapezoidVertices(params)),
  scaleParams: (params, scaleX, scaleY) => ({
    ...params,
    ...(params.cornerRadius === undefined ? {} : { cornerRadius: params.cornerRadius * Math.sqrt(scaleX * scaleY) }),
  }),
});

/** 梯形（`trapezoid`）的静态 Core 依赖提供者，用于向 Core 注册 `trapezoidShapeDefinition` */
export const trapezoidShapeProvider: CoreDependencyProvider = Object.freeze<CoreDependencyProvider>({
  key: { capability: 'shape', name: trapezoidShapeDefinition.name },
  makeDefinition: () => trapezoidShapeDefinition,
});
