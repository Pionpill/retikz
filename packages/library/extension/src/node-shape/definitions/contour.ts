import type { CoreDependencyProvider, ScenePrimitive } from '@retikz/core';
import {
  boundaryFromContour,
  contourCommands,
  contourToPathCommands,
  contourToPathPrimitive,
  defineShape,
  pointsConnectionEnvelope,
} from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { boundsOf, centerOfBounds, halfAxesOfBounds, localToWorld, vector2, verticesToSegments } from '@retikz/math';
import type { CenteredBox, Position } from '@retikz/math';
import type { infer as ZodInfer } from 'zod';
import { array, number, strictObject, tuple } from 'zod';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../../errors';
import { BuiltinExtensionShapeName } from '../constants';

const ContourShapeParamsSchema = strictObject({
  /** 按绘制顺序排列的二维顶点列表，至少包含 3 个顶点以构成闭合轮廓 */
  points: array(tuple([number(), number()]))
    .min(3)
    .describe('At least three two-dimensional vertices forming a closed contour in order.'),
  /** 所有拐角的统一圆角半径（用户单位），省略或为 `0` 时保持尖角，单个拐角会自动钳制以避免自交 */
  cornerRadius: NonNegativeNumberSchema.optional().describe(
    'Uniform per-vertex fillet radius in user units; 0 / omitted = sharp corners. Clamped per corner to the largest non-self-intersecting fillet.',
  ),
});

/**
 * 自定义闭合轮廓形状（`contour`）的参数类型
 * @description 包含按顺序排列的闭合轮廓顶点列表 `points`（至少 3 个点）及可选的统一拐角圆角半径 `cornerRadius`
 */
export type ContourShapeParams = ZodInfer<typeof ContourShapeParamsSchema>;

/**
 * 将输入顶点平移到以轴对齐包围盒中心为原点的局部坐标系
 * @param params 轮廓形状参数
 * @returns 居中后的局部顶点坐标数组
 * @throws {RetikzExtensionError} 当 `points` 为空而无法计算包围盒时抛出
 */
const centeredPoints = (params: ContourShapeParams): Array<Position> => {
  // 计算点集轴对齐包围盒的中心
  const aabbCenterOf = (points: Array<Position>): Position => {
    const bounds = boundsOf(points);
    if (bounds === undefined) {
      throw new RetikzExtensionError({
        code: RetikzExtensionErrorCode.GeometryInvalid,
        message: 'contour: points must contain at least one vertex.',
        details: { pointCount: points.length, shape: 'contour' },
      });
    }

    return centerOfBounds(bounds);
  };

  const center = aabbCenterOf(params.points);
  return params.points.map(pointValue => vector2.sub(pointValue, center));
};

/**
 * 将居中后的轮廓顶点变换到节点所在的世界坐标系
 * @param rect 节点的中心包围盒与旋转变换信息
 * @param params 轮廓形状参数
 * @returns 世界坐标系下的闭合轮廓顶点数组
 */
const worldVertices = (rect: CenteredBox, params: ContourShapeParams): Array<Position> =>
  centeredPoints(params).map(vertex => localToWorld(rect, vertex));

/**
 * 自定义闭合轮廓形状定义（`contour`）
 * @description 按给定顶点顺序绘制任意闭合多边形轮廓，并自动将顶点包围盒中心对齐到节点中心。
 * 外接尺寸直接由输入顶点的轴对齐包围盒决定，支持通过 `cornerRadius` 对各拐角施加统一圆角；
 * 节点缩放时会分别按横向和纵向比例缩放顶点坐标，并按面积比例缩放圆角半径
 */
export const contourShapeDefinition = defineShape<ContourShapeParams>({
  name: BuiltinExtensionShapeName.Contour,
  paramsSchema: ContourShapeParamsSchema,
  computeCircumscribedGeometry: (_halfWidth, _halfHeight, params) => {
    const bounds = boundsOf(params.points);
    if (bounds === undefined) {
      throw new RetikzExtensionError({
        code: RetikzExtensionErrorCode.GeometryInvalid,
        message: 'contour: points must contain at least one vertex.',
        details: { pointCount: params.points.length, shape: 'contour' },
      });
    }

    return halfAxesOfBounds(bounds);
  },
  computeBoundaryPoint: (rect, toward, params) => {
    const center: Position = [rect.x, rect.y];
    return (
      boundaryFromContour(verticesToSegments(worldVertices(rect, params)), params.cornerRadius, center, toward) ??
      center
    );
  },
  resolveAnchor: () => undefined,
  computeConnectionEnvelope: (_rect, kind, params) => pointsConnectionEnvelope(centeredPoints(params), kind),
  *emit(rect, style, round, params): Iterable<ScenePrimitive> {
    const commands = contourToPathCommands(
      contourCommands(verticesToSegments(worldVertices(rect, params)), params.cornerRadius),
      round,
    );
    yield contourToPathPrimitive(commands, style);
  },
  scaleParams: (params, scaleX, scaleY) => ({
    points: params.points.map(([x, y]): Position => [x * scaleX, y * scaleY]),
    ...(params.cornerRadius === undefined ? {} : { cornerRadius: params.cornerRadius * Math.sqrt(scaleX * scaleY) }),
  }),
});

/** 自定义闭合轮廓形状（`contour`）的静态 Core 依赖提供者，用于向 Core 注册 `contourShapeDefinition` */
export const contourShapeProvider: CoreDependencyProvider = Object.freeze<CoreDependencyProvider>({
  key: { capability: 'shape', name: contourShapeDefinition.name },
  makeDefinition: () => contourShapeDefinition,
});
