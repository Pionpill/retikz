import type { CoreDependencyProvider } from '@retikz/core';
import { defineShape } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import type { Position } from '@retikz/math';
import type { infer as ZodInfer } from 'zod';
import { strictObject } from 'zod';

import { BuiltinExtensionShapeName } from '../constants';
import {
  circumscribeRoundedPolygon,
  emitPolygon,
  polygonAnchor,
  polygonBoundaryPoint,
  polygonConnectionEnvelope,
} from './polygon';

const HexagonShapeParamsSchema = strictObject({
  /**
   * 左右两侧尖肩的水平深度（用户单位），绘制时会钳制在最终外接半宽以内
   * @default 12
   */
  shoulderDepth: NonNegativeNumberSchema.optional().describe('Horizontal depth of each shoulder in user units.'),
  /** 所有拐角的统一圆角半径（用户单位），省略或为 `0` 时保持尖角 */
  cornerRadius: NonNegativeNumberSchema.optional().describe('Uniform corner radius in user units.'),
});

/**
 * 长六边形（`hexagon`）的参数类型
 * @description 支持通过 `shoulderDepth` 配置左右两侧尖肩的水平深度，并通过 `cornerRadius` 配置所有拐角的统一圆角半径
 */
export type HexagonShapeParams = ZodInfer<typeof HexagonShapeParamsSchema>;

const shoulderDepthOf = (params: HexagonShapeParams): number => params.shoulderDepth ?? 12;

/**
 * 将尖肩深度钳制在最终半宽以内，保证上下水平边不发生反向交叉
 * @param halfWidth 最终外接矩形的半宽
 * @param params 长六边形参数
 * @returns 实际生效的尖肩水平深度
 */
const effectiveShoulderDepth = (halfWidth: number, params: HexagonShapeParams): number =>
  Math.min(halfWidth, shoulderDepthOf(params));

/**
 * 构造根据最终外接矩形半轴生成长六边形局部顶点的函数
 * @param params 长六边形参数
 * @returns 接收最终半宽与半高并返回 6 个顺时针局部顶点的函数
 */
const hexagonVertices =
  (params: HexagonShapeParams) =>
  (halfWidth: number, halfHeight: number): Array<Position> => {
    const shoulderDepth = effectiveShoulderDepth(halfWidth, params);
    const innerX = halfWidth - shoulderDepth;

    return [
      [-innerX, -halfHeight],
      [innerX, -halfHeight],
      [halfWidth, 0],
      [innerX, halfHeight],
      [-innerX, halfHeight],
      [-halfWidth, 0],
    ];
  };

/**
 * 长六边形定义（`hexagon`）
 * @description 绘制上下为水平直边、左右两侧向外凸出尖肩的闭合六边形轮廓，常用于流程准备步骤或横向标签节点。
 * 包裹内容时会沿水平方向向外增加肩深，并在设置圆角时自动扩展外接尺寸以完整容纳内容区域，支持标准八方向外接矩形锚点
 */
export const hexagonShapeDefinition = defineShape<HexagonShapeParams>({
  name: BuiltinExtensionShapeName.Hexagon,
  paramsSchema: HexagonShapeParamsSchema,
  computeCircumscribedGeometry: (innerHalfWidth, innerHalfHeight, params) => {
    const sharp = { halfWidth: innerHalfWidth + shoulderDepthOf(params), halfHeight: innerHalfHeight };
    return circumscribeRoundedPolygon(
      BuiltinExtensionShapeName.Hexagon,
      innerHalfWidth,
      innerHalfHeight,
      sharp,
      params.cornerRadius,
      hexagonVertices(params),
    );
  },
  computeBoundaryPoint: (bounds, toward, params) =>
    polygonBoundaryPoint(bounds, toward, params.cornerRadius, hexagonVertices(params)),
  resolveAnchor: polygonAnchor,
  computeConnectionEnvelope: (bounds, kind, params) => polygonConnectionEnvelope(bounds, kind, hexagonVertices(params)),
  emit: (bounds, style, round, params) =>
    emitPolygon(bounds, style, round, params.cornerRadius, hexagonVertices(params)),
  scaleParams: (params, scaleX, scaleY) => ({
    ...params,
    ...(params.shoulderDepth === undefined ? {} : { shoulderDepth: params.shoulderDepth * Math.sqrt(scaleX * scaleY) }),
    ...(params.cornerRadius === undefined ? {} : { cornerRadius: params.cornerRadius * Math.sqrt(scaleX * scaleY) }),
  }),
});

/** 长六边形（`hexagon`）的静态 Core 依赖提供者，用于向 Core 注册 `hexagonShapeDefinition` */
export const hexagonShapeProvider: CoreDependencyProvider = Object.freeze<CoreDependencyProvider>({
  key: { capability: 'shape', name: hexagonShapeDefinition.name },
  makeDefinition: () => hexagonShapeDefinition,
});
