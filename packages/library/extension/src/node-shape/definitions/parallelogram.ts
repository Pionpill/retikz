import type { CoreDependencyProvider } from '@retikz/core';
import { defineShape } from '@retikz/core';
import { NonNegativeNumberSchema, PositiveNumberSchema } from '@retikz/foundation';
import { DEG_TO_RAD } from '@retikz/math';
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

const ParallelogramShapeParamsSchema = strictObject({
  /**
   * 上边相对下边的水平偏移方向，`'right'` 表示向右倾斜，`'left'` 表示向左倾斜
   * @default 'right'
   */
  slantDirection: zodEnum(['left', 'right']).optional().describe('Direction of the top-edge horizontal offset.'),
  /**
   * 斜边与水平底边之间的夹角（角度制，取值范围为 0 到 90 度，为 `90` 时退化为矩形）
   * @default 70
   */
  slantAngle: PositiveNumberSchema.max(90).optional().describe('Angle between the slanted side and horizontal edge.'),
  /** 所有拐角的统一圆角半径（用户单位），省略或为 `0` 时保持尖角 */
  cornerRadius: NonNegativeNumberSchema.optional().describe('Uniform corner radius in user units.'),
});

/**
 * 平行四边形（`parallelogram`）的参数类型
 * @description 支持通过 `slantDirection` 配置倾斜方向、通过 `slantAngle` 配置斜边倾角，以及通过 `cornerRadius` 配置统一拐角圆角半径
 */
export type ParallelogramShapeParams = ZodInfer<typeof ParallelogramShapeParamsSchema>;

const directionOf = (params: ParallelogramShapeParams): 'left' | 'right' => params.slantDirection ?? 'right';

const angleOf = (params: ParallelogramShapeParams): number => params.slantAngle ?? 70;

/**
 * 根据总高度与斜边倾角计算上下边之间的水平错位距离
 * @description 结果接近整数时会吸附为精确整数以消除三角函数浮点误差
 * @param halfHeight 外接矩形的半高
 * @param params 平行四边形参数
 * @returns 上下边相对彼此的水平错位长度，倾角为 `90` 度时返回 `0`
 */
const slantOffset = (halfHeight: number, params: ParallelogramShapeParams): number => {
  const angle = angleOf(params);
  if (angle === 90) return 0;

  const offset = (2 * halfHeight) / Math.tan(angle * DEG_TO_RAD);
  const integer = Math.round(offset);

  return Math.abs(offset - integer) <= 1e-12 * Math.max(1, Math.abs(offset)) ? integer : offset;
};

/**
 * 构造根据最终外接矩形半轴生成平行四边形局部顶点的函数
 * @param params 平行四边形参数
 * @returns 接收最终半宽与半高并返回 4 个顺时针局部顶点的函数
 */
const parallelogramVertices =
  (params: ParallelogramShapeParams) =>
  (halfWidth: number, halfHeight: number): Array<Position> => {
    const offset = slantOffset(halfHeight, params);
    if (directionOf(params) === 'right') {
      return [
        [-halfWidth + offset, -halfHeight],
        [halfWidth, -halfHeight],
        [halfWidth - offset, halfHeight],
        [-halfWidth, halfHeight],
      ];
    }

    return [
      [-halfWidth, -halfHeight],
      [halfWidth - offset, -halfHeight],
      [halfWidth, halfHeight],
      [-halfWidth + offset, halfHeight],
    ];
  };

/**
 * 平行四边形定义（`parallelogram`）
 * @description 绘制上下边水平、左右边按指定倾角平行倾斜的闭合四边形轮廓，常用于流程图的输入与输出节点。
 * 包裹内容时会根据高度与倾角沿水平方向向外扩展以容纳内容区域，并在设置圆角时自动扩展外接尺寸，支持标准八方向外接矩形锚点
 */
export const parallelogramShapeDefinition = defineShape<ParallelogramShapeParams>({
  name: BuiltinExtensionShapeName.Parallelogram,
  paramsSchema: ParallelogramShapeParamsSchema,
  computeCircumscribedGeometry: (innerHalfWidth, innerHalfHeight, params) => {
    const sharp = {
      halfWidth: innerHalfWidth + Math.abs(slantOffset(innerHalfHeight, params)),
      halfHeight: innerHalfHeight,
    };
    return circumscribeRoundedPolygon(
      BuiltinExtensionShapeName.Parallelogram,
      innerHalfWidth,
      innerHalfHeight,
      sharp,
      params.cornerRadius,
      parallelogramVertices(params),
    );
  },
  computeBoundaryPoint: (bounds, toward, params) =>
    polygonBoundaryPoint(bounds, toward, params.cornerRadius, parallelogramVertices(params)),
  resolveAnchor: polygonAnchor,
  computeConnectionEnvelope: (bounds, kind, params) =>
    polygonConnectionEnvelope(bounds, kind, parallelogramVertices(params)),
  emit: (bounds, style, round, params) =>
    emitPolygon(bounds, style, round, params.cornerRadius, parallelogramVertices(params)),
  scaleParams: (params, scaleX, scaleY) => ({
    ...params,
    ...(params.cornerRadius === undefined ? {} : { cornerRadius: params.cornerRadius * Math.sqrt(scaleX * scaleY) }),
  }),
});

/** 平行四边形（`parallelogram`）的静态 Core 依赖提供者，用于向 Core 注册 `parallelogramShapeDefinition` */
export const parallelogramShapeProvider: CoreDependencyProvider = Object.freeze<CoreDependencyProvider>({
  key: { capability: 'shape', name: parallelogramShapeDefinition.name },
  makeDefinition: () => parallelogramShapeDefinition,
});
