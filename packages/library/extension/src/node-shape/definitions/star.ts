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
  /** 星形的外尖数量，取值为 3 到 1024 之间的整数 */
  points: number()
    .int()
    .min(3)
    .max(maxStarPoints)
    .describe(`Number of star points (3..${maxStarPoints}); capped to bound vertex count (mirrors polygon sides).`),
  /** 内凹顶点到中心的半径（用户单位） */
  innerRadius: PositiveNumberSchema.describe('Inner (notch) radius in user units.'),
  /** 外尖顶点到中心的半径（用户单位），必须严格大于 `innerRadius` */
  outerRadius: PositiveNumberSchema.describe('Outer (tip) radius in user units; must be > innerRadius.'),
  /**
   * 形状自身的旋转角度（角度制），`0` 度时首个外尖指向屏幕正上方，正值顺时针旋转，并与节点旋转叠加
   * @default 0
   */
  rotate: number()
    .optional()
    .describe(
      'Shape self-rotation in degrees; default 0 = first tip points up (screen -y / top); positive rotates clockwise (screen). Composes with Node.rotate.',
    ),
  /** 所有顶点的统一圆角半径（用户单位），省略或为 `0` 时保持尖角，单个拐角会自动钳制以避免自交 */
  cornerRadius: NonNegativeNumberSchema.optional().describe(
    'Corner radius in user units; 0 / omitted = sharp corners. Clamped per corner to the largest non-self-intersecting fillet.',
  ),
}).refine(params => params.outerRadius > params.innerRadius, {
  message: 'outerRadius must be greater than innerRadius',
});

/**
 * 星形（`star`）的参数类型
 * @description 通过外尖数量 `points`、内凹半径 `innerRadius` 与外尖半径 `outerRadius` 定义星形轮廓，
 * 并支持可选的自旋角度 `rotate` 与统一拐角圆角半径 `cornerRadius`
 */
export type StarShapeParams = ZodInfer<typeof StarShapeParamsSchema>;

/** 星形的派生局部几何信息 */
type StarGeometry = {
  /** 按外尖与内凹交替顺序排列的局部顶点数组 */
  vertices: Array<Position>;
  /** 对称轴对齐包围盒的半宽与半高 */
  aabbHalfAxes: { halfWidth: number; halfHeight: number };
};

/**
 * 按外尖与内凹交替排列的序号计算单个星形顶点的局部坐标
 * @description 偶数序号对应外尖顶点，奇数序号对应内凹顶点
 * @param params 星形参数
 * @param index 顶点序号，范围为 `0` 到 `2 * params.points - 1`
 * @returns 相对星形中心的二维局部坐标
 */
const starVertex = (params: StarShapeParams, index: number): Position => {
  const angle = ((params.rotate ?? 0) + index * (180 / params.points) - 90) * DEG_TO_RAD;
  const radius = index % 2 === 0 ? params.outerRadius : params.innerRadius;
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
};

/**
 * 计算星形的全部局部顶点及关于中心对称的轴对齐包围盒半轴
 * @param params 星形参数
 * @returns 包含局部顶点数组与外接半轴的派生几何
 */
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

/**
 * 将星形各顶点直接变换到节点所在的世界坐标系
 * @param rect 节点的中心包围盒与旋转变换信息
 * @param params 星形参数
 * @returns 世界坐标系下的闭合星形顶点数组
 */
const worldVertices = (rect: CenteredBox, params: StarShapeParams): Array<Position> => {
  // 发射路径与边界查询仅消费世界顶点，直接逐点变换以避免额外计算半轴或保留局部顶点数组
  const vertices = new Array<Position>(2 * params.points);
  for (let index = 0; index < vertices.length; index++) vertices[index] = localToWorld(rect, starVertex(params, index));
  return vertices;
};

/**
 * 星形定义（`star`）
 * @description 绘制由外尖与内凹交替顶点构成的闭合多角星轮廓，外接尺寸直接由内外半径、角数与自旋角度决定。
 * 支持按从 `0` 开始的索引查询外尖锚点（`tip-0` 起）与内凹锚点（`notch-0` 起）；
 * 节点缩放时会按面积比例同步缩放内外半径与圆角半径
 */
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

/** 星形（`star`）的静态 Core 依赖提供者，用于向 Core 注册 `starShapeDefinition` */
export const starShapeProvider: CoreDependencyProvider = Object.freeze<CoreDependencyProvider>({
  key: { capability: 'shape', name: starShapeDefinition.name },
  makeDefinition: () => starShapeDefinition,
});
