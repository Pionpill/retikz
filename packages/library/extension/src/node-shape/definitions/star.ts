import type { CoreDependencyProvider, ScenePrimitive, ShapeAnchorName } from '@retikz/core';
import {
  boundaryFromContour,
  contourCommands,
  contourToPathCommands,
  contourToPathPrimitive,
  defineShape,
  pointsConnectionEnvelope,
} from '@retikz/core';
import { NonNegativeNumberSchema, PositiveNumberSchema } from '@retikz/foundation';
import { DEG_TO_RAD, localToWorld, verticesToSegments } from '@retikz/math';
import type { CenteredBox, Position } from '@retikz/math';
import type { infer as ZodInfer } from 'zod';
import { number, strictObject } from 'zod';

import { BuiltinExtensionShapeName } from '../constants';

const maxStarPoints = 1024;

const StarShapeParamsSchema = strictObject({
  points: number()
    .int()
    .min(3)
    .max(maxStarPoints)
    .describe(`Number of star points (3..${maxStarPoints}); capped to bound vertex count (mirrors polygon sides).`),
  innerRadius: PositiveNumberSchema.describe('Inner (notch) radius in user units.'),
  outerRadius: PositiveNumberSchema.describe('Outer (tip) radius in user units; must be > innerRadius.'),
  rotate: number()
    .optional()
    .describe(
      'Shape self-rotation in degrees; default 0 = first tip points up (screen -y / top); positive rotates clockwise (screen). Composes with Node.rotate.',
    ),
  cornerRadius: NonNegativeNumberSchema.optional().describe(
    'Corner radius in user units; 0 / omitted = sharp corners. Clamped per corner to the largest non-self-intersecting fillet.',
  ),
}).refine(params => params.outerRadius > params.innerRadius, {
  message: 'outerRadius must be greater than innerRadius',
});

/** Star 形状的参数 */
export type StarShapeParams = ZodInfer<typeof StarShapeParamsSchema>;

/** Star 的派生几何 */
type StarGeometry = {
  vertices: Array<Position>;
  aabbHalfAxes: { halfWidth: number; halfHeight: number };
};

/** 按交替顶点的序号计算局部位置 */
const starVertex = (params: StarShapeParams, index: number): Position => {
  const angle = ((params.rotate ?? 0) + index * (180 / params.points) - 90) * DEG_TO_RAD;
  const radius = index % 2 === 0 ? params.outerRadius : params.innerRadius;
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
};
/** 计算 Star 顶点与 AABB */
const starGeometry = (params: StarShapeParams): StarGeometry => {
  const { points } = params;
  const vertices: Array<Position> = [];
  let maxAbsX = 0;
  let maxAbsY = 0;

  for (let index = 0; index < 2 * points; index += 1) {
    const [x, y] = starVertex(params, index);
    vertices.push([x, y]);
    maxAbsX = Math.max(maxAbsX, Math.abs(x));
    maxAbsY = Math.max(maxAbsY, Math.abs(y));
  }

  return { vertices, aabbHalfAxes: { halfWidth: maxAbsX, halfHeight: maxAbsY } };
};

/** 星形局部顶点转换为世界坐标 */
const worldVertices = (rect: CenteredBox, params: StarShapeParams): Array<Position> => {
  // ⚡发射和边界查询只消费世界顶点，不计算半轴或保存局部顶点数组。
  const vertices = new Array<Position>(2 * params.points);
  for (let index = 0; index < vertices.length; index++) vertices[index] = localToWorld(rect, starVertex(params, index));
  return vertices;
};

/** 可选 Star 形状 Definition */
export const starShapeDefinition = defineShape<StarShapeParams>({
  name: BuiltinExtensionShapeName.Star,
  paramsSchema: StarShapeParamsSchema,
  computeCircumscribedGeometry: (_halfWidth, _halfHeight, params) => starGeometry(params).aabbHalfAxes,
  computeBoundaryPoint: (rect, toward, params) => {
    const vertices = worldVertices(rect, params);
    const center = localToWorld(rect, [0, 0]);
    return boundaryFromContour(verticesToSegments(vertices), params.cornerRadius, center, toward) ?? center;
  },
  resolveAnchor: (rect, name: ShapeAnchorName, params) => {
    const tip = /^tip-(\d+)$/.exec(name);
    if (tip) {
      const index = 2 * Number(tip[1]);
      return index < params.points * 2 ? localToWorld(rect, starVertex(params, index)) : undefined;
    }

    const notch = /^notch-(\d+)$/.exec(name);
    if (notch) {
      const index = 2 * Number(notch[1]) + 1;
      return index < params.points * 2 ? localToWorld(rect, starVertex(params, index)) : undefined;
    }

    return undefined;
  },
  computeConnectionEnvelope: (_rect, kind, params) => pointsConnectionEnvelope(starGeometry(params).vertices, kind),
  *emit(rect, style, round, params): Iterable<ScenePrimitive> {
    const commands = contourToPathCommands(
      contourCommands(verticesToSegments(worldVertices(rect, params)), params.cornerRadius),
      round,
    );
    yield contourToPathPrimitive(commands, style);
  },
  scaleParams: (params, scaleX, scaleY) => {
    const factor = Math.sqrt(scaleX * scaleY);
    return {
      ...params,
      innerRadius: params.innerRadius * factor,
      outerRadius: params.outerRadius * factor,
      ...(params.cornerRadius === undefined ? {} : { cornerRadius: params.cornerRadius * factor }),
    };
  },
});

/** Star 的静态 Core provider */
export const starShapeProvider: CoreDependencyProvider = Object.freeze<CoreDependencyProvider>({
  key: { capability: 'shape', name: starShapeDefinition.name },
  makeDefinition: () => starShapeDefinition,
});
