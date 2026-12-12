import type { CoreDependencyProvider, ScenePrimitive } from '@retikz/core';
import {
  CenterAnchor,
  boundaryFromContour,
  contourCommands,
  contourToPathCommands,
  contourToPathPrimitive,
  defineShape,
  isDirectionalAnchor,
  pointsConnectionEnvelope,
  rect,
} from '@retikz/core';
import { PositiveNumberSchema } from '@retikz/foundation';
import { localToWorld, verticesToSegments } from '@retikz/math';
import type { CenteredBox, Position } from '@retikz/math';
import type { infer as ZodInfer } from 'zod';
import { strictObject, union } from 'zod';

import { BuiltinExtensionShapeName } from '../constants';

const CrossDimensionSchema = strictObject({
  /** 未指定具体轴向或方位时的兜底尺寸（用户单位） */
  default: PositiveNumberSchema.describe('Fallback dimension in user units.'),
  /** 水平轴向的尺寸覆盖值（用户单位），省略时回退到 `default` */
  horizontal: PositiveNumberSchema.optional().describe('Horizontal-axis override in user units.'),
  /** 垂直轴向的尺寸覆盖值（用户单位），省略时回退到 `default` */
  vertical: PositiveNumberSchema.optional().describe('Vertical-axis override in user units.'),
});

const CrossHeightSchema = CrossDimensionSchema.extend({
  /** 上臂从中心向上延伸的长度（用户单位），省略时依次回退到 `vertical` 与 `default` */
  top: PositiveNumberSchema.optional().describe('Top-side override in user units.'),
  /** 右臂从中心向右延伸的长度（用户单位），省略时依次回退到 `horizontal` 与 `default` */
  right: PositiveNumberSchema.optional().describe('Right-side override in user units.'),
  /** 下臂从中心向下延伸的长度（用户单位），省略时依次回退到 `vertical` 与 `default` */
  bottom: PositiveNumberSchema.optional().describe('Bottom-side override in user units.'),
  /** 左臂从中心向左延伸的长度（用户单位），省略时依次回退到 `horizontal` 与 `default` */
  left: PositiveNumberSchema.optional().describe('Left-side override in user units.'),
});

const CrossShapeParamsSchema = strictObject({
  /** 横竖臂的粗细（用户单位），支持单一正数或按轴向覆盖的对象；省略时默认取对应外接尺寸的三分之一 */
  width: union([PositiveNumberSchema, CrossDimensionSchema])
    .optional()
    .describe('Arm thickness: scalar or horizontal/vertical overrides.'),
  /** 各方向臂从十字中心向外延伸的长度（用户单位），支持单一正数或按方位与轴向逐级覆盖的对象；省略时默认取对应外接半轴 */
  height: union([PositiveNumberSchema, CrossHeightSchema])
    .optional()
    .describe('Arm extent: scalar or side overrides with horizontal/vertical fallbacks.'),
});

/**
 * 十字形状（`cross`）的参数类型
 * @description 支持通过 `width` 指定横竖臂粗细、通过 `height` 指定四向臂长，均支持统一数值或分轴/分向覆盖配置
 */
export type CrossShapeParams = ZodInfer<typeof CrossShapeParamsSchema>;

type CrossDimension = NonNullable<CrossShapeParams['width']>;

type CrossHeight = NonNullable<CrossShapeParams['height']>;

/** 十字形状的派生局部几何 */
type CrossGeometry = {
  /** 相对十字中心排列的 12 个闭合轮廓顶点 */
  vertices: Array<Position>;
  /** 外接矩形的半宽 */
  halfWidth: number;
  /** 外接矩形的半高 */
  halfHeight: number;
  /** 因四向臂长不对称导致的外接矩形中心相对十字中心的偏移量 */
  offset: Position;
};

/**
 * 解析十字单侧臂长，按方位覆写、所属轴向覆写、配置默认值与兜底值的顺序依次回退
 * @param value 参数中传入的臂长配置
 * @param side 目标方位
 * @param axis 目标方位所属轴向
 * @param fallback 未命中任何显式配置时使用的兜底臂长
 * @returns 解析后的单侧臂长
 */
const resolveCrossSideValue = (
  value: number | CrossHeight | undefined,
  side: 'top' | 'right' | 'bottom' | 'left',
  axis: 'horizontal' | 'vertical',
  fallback: number,
): number => {
  if (typeof value === 'number') return value;
  return value?.[side] ?? value?.[axis] ?? value?.default ?? fallback;
};

/**
 * 计算十字的局部 12 顶点轮廓、外接半轴以及非对称臂长产生的中心偏移
 * @param params 十字形状参数
 * @param fallbackHalfWidth 未显式指定水平臂长或纵向臂宽时的参考半宽
 * @param fallbackHalfHeight 未显式指定垂直臂长或横向臂宽时的参考半高
 * @returns 包含顶点、外接半轴与中心偏移的派生几何
 */
const crossGeometry = (
  params: CrossShapeParams,
  fallbackHalfWidth: number,
  fallbackHalfHeight: number,
): CrossGeometry => {
  // 按轴向覆写、配置默认值与兜底值的顺序解析臂宽
  const resolveCrossAxisValue = (
    value: number | CrossDimension | CrossHeight | undefined,
    axis: 'horizontal' | 'vertical',
    fallback: number,
  ): number => {
    if (typeof value === 'number') return value;
    return value?.[axis] ?? value?.default ?? fallback;
  };

  const horizontalWidth = resolveCrossAxisValue(params.width, 'horizontal', (fallbackHalfHeight * 2) / 3);
  const verticalWidth = resolveCrossAxisValue(params.width, 'vertical', (fallbackHalfWidth * 2) / 3);
  const topHeight = resolveCrossSideValue(params.height, 'top', 'vertical', fallbackHalfHeight);
  const rightHeight = resolveCrossSideValue(params.height, 'right', 'horizontal', fallbackHalfWidth);
  const bottomHeight = resolveCrossSideValue(params.height, 'bottom', 'vertical', fallbackHalfHeight);
  const leftHeight = resolveCrossSideValue(params.height, 'left', 'horizontal', fallbackHalfWidth);
  const halfHorizontalWidth = horizontalWidth / 2;
  const halfVerticalWidth = verticalWidth / 2;
  const halfWidth = Math.max((leftHeight + rightHeight) / 2, halfVerticalWidth);
  const halfHeight = Math.max((topHeight + bottomHeight) / 2, halfHorizontalWidth);
  const offset: Position = [(rightHeight - leftHeight) / 2, (bottomHeight - topHeight) / 2];
  const vertices: Array<Position> = [
    [-halfVerticalWidth, -topHeight],
    [halfVerticalWidth, -topHeight],
    [halfVerticalWidth, -halfHorizontalWidth],
    [rightHeight, -halfHorizontalWidth],
    [rightHeight, halfHorizontalWidth],
    [halfVerticalWidth, halfHorizontalWidth],
    [halfVerticalWidth, bottomHeight],
    [-halfVerticalWidth, bottomHeight],
    [-halfVerticalWidth, halfHorizontalWidth],
    [-leftHeight, halfHorizontalWidth],
    [-leftHeight, -halfHorizontalWidth],
    [-halfVerticalWidth, -halfHorizontalWidth],
  ];

  return { vertices, halfWidth, halfHeight, offset };
};

/**
 * 将十字轮廓顶点转换为相对外接矩形中心的局部坐标
 * @param bounds 节点的最终外接矩形
 * @param params 十字形状参数
 * @returns 相对外接矩形中心的局部顶点数组
 */
const crossLocalVertices = (bounds: CenteredBox, params: CrossShapeParams): Array<Position> => {
  const geometry = crossGeometry(params, bounds.width / 2, bounds.height / 2);
  return geometry.vertices.map(([x, y]) => [x - geometry.offset[0], y - geometry.offset[1]]);
};

/**
 * 将十字轮廓顶点映射到世界坐标系
 * @param bounds 节点的最终外接矩形与旋转变换信息
 * @param params 十字形状参数
 * @returns 世界坐标系下的闭合轮廓顶点数组
 */
const crossVertices = (bounds: CenteredBox, params: CrossShapeParams): Array<Position> =>
  crossLocalVertices(bounds, params).map(point => localToWorld(bounds, point));

/**
 * 根据内容半轴推导可容纳内容区域的十字外接几何
 * @param halfWidth 内容区域的半宽
 * @param halfHeight 内容区域的半高
 * @param params 十字形状参数
 * @returns 派生后的十字外接几何
 */
const circumscribeCross = (halfWidth: number, halfHeight: number, params: CrossShapeParams): CrossGeometry =>
  crossGeometry(params, halfWidth * 3, halfHeight * 3);

/**
 * 十字形状定义（`cross`）
 * @description 绘制由横向与纵向两条交叉臂组成的 12 顶点闭合轮廓，支持对称或四向非对称的臂宽与臂长配置。
 * 未显式指定尺寸时，默认将臂宽设为外接尺寸的三分之一以使中心交汇区容纳节点内容；
 * 非对称臂长会自动计算中心偏移量，并支持标准八方向外接矩形锚点
 */
export const crossShapeDefinition = defineShape<CrossShapeParams>({
  name: BuiltinExtensionShapeName.Cross,
  paramsSchema: CrossShapeParamsSchema,
  computeCircumscribedGeometry: (halfWidth, halfHeight, params) => {
    const geometry = circumscribeCross(halfWidth, halfHeight, params);
    return {
      halfWidth: geometry.halfWidth,
      halfHeight: geometry.halfHeight,
      offset: circumscribeCross(0, 0, params).offset,
    };
  },
  computeBoundaryPoint: (bounds, toward, params) => {
    const center: Position = [bounds.x, bounds.y];
    return boundaryFromContour(verticesToSegments(crossVertices(bounds, params)), undefined, center, toward) ?? center;
  },
  resolveAnchor: (bounds, name) => {
    if (name === CenterAnchor.Center) return undefined;
    return isDirectionalAnchor(name) ? rect.anchor(bounds, name) : undefined;
  },
  computeConnectionEnvelope: (bounds, kind, params) =>
    pointsConnectionEnvelope(crossLocalVertices(bounds, params), kind),
  *emit(bounds, style, round, params): Iterable<ScenePrimitive> {
    const commands = contourToPathCommands(contourCommands(verticesToSegments(crossVertices(bounds, params))), round);
    yield contourToPathPrimitive(commands, style);
  },
});

/** 十字形状（`cross`）的静态 Core 依赖提供者，用于向 Core 注册 `crossShapeDefinition` */
export const crossShapeProvider: CoreDependencyProvider = Object.freeze<CoreDependencyProvider>({
  key: { capability: 'shape', name: crossShapeDefinition.name },
  makeDefinition: () => crossShapeDefinition,
});
