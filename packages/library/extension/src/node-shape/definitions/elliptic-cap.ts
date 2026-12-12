import type { PathCommand } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { worldToLocal } from '@retikz/math';
import type { CenteredBox, Position } from '@retikz/math';
import type { infer as ZodInfer } from 'zod';
import { enum as zodEnum, strictObject } from 'zod';

/** 轴向半椭圆端形状共享的参数校验 schema */
export const EllipticCapShapeParamsSchema = strictObject({
  /**
   * 两个半椭圆端盖所在的主轴方向
   * @default 'vertical'
   */
  axis: zodEnum(['vertical', 'horizontal']).optional().describe('Main axis of the elliptic caps.'),
  /**
   * 单个半椭圆端盖沿主轴方向的深度（用户单位），为 `0` 时退化为矩形，绘制时会钳制在对应外接半轴以内
   * @default 8
   */
  capDepth: NonNegativeNumberSchema.optional().describe('Depth of each elliptic cap in user units.'),
});

/** 轴向半椭圆端形状共享的参数类型 */
export type EllipticCapShapeParams = ZodInfer<typeof EllipticCapShapeParamsSchema>;

const axisOf = (params: EllipticCapShapeParams): 'vertical' | 'horizontal' => params.axis ?? 'vertical';

const capDepthOf = (params: EllipticCapShapeParams): number => params.capDepth ?? 8;

/**
 * 求从局部原点沿给定方向发射的射线与线段的最近正向交点参数
 * @param direction 射线方向向量
 * @param from 线段起点
 * @param to 线段终点
 * @returns 有效正向交点对应的射线比例参数，平行或无交点时返回 `undefined`
 */
const rayLineParameter = (direction: Position, from: Position, to: Position): number | undefined => {
  const edgeX = to[0] - from[0];
  const edgeY = to[1] - from[1];
  const determinant = direction[0] * -edgeY + edgeX * direction[1];
  if (Math.abs(determinant) < 1e-12) return undefined;

  const rayParameter = (from[0] * -edgeY + edgeX * from[1]) / determinant;
  const edgeParameter = (direction[0] * from[1] - from[0] * direction[1]) / determinant;

  return rayParameter > 1e-12 && edgeParameter >= -1e-9 && edgeParameter <= 1 + 1e-9 ? rayParameter : undefined;
};

/**
 * 求从局部原点沿给定方向发射的射线与轴对齐椭圆的所有正向交点参数
 * @param direction 射线方向向量
 * @param center 椭圆中心坐标
 * @param radiusX 椭圆水平半轴长度
 * @param radiusY 椭圆垂直半轴长度
 * @returns 所有大于容差的正向交点比例参数数组，无交点或半轴非正时返回空数组
 */
const rayEllipseParameters = (
  direction: Position,
  center: Position,
  radiusX: number,
  radiusY: number,
): Array<number> => {
  if (radiusX <= 0 || radiusY <= 0) return [];

  const a = (direction[0] * direction[0]) / (radiusX * radiusX) + (direction[1] * direction[1]) / (radiusY * radiusY);
  const b =
    (-2 * direction[0] * center[0]) / (radiusX * radiusX) + (-2 * direction[1] * center[1]) / (radiusY * radiusY);
  const c = (center[0] * center[0]) / (radiusX * radiusX) + (center[1] * center[1]) / (radiusY * radiusY) - 1;
  const discriminant = b * b - 4 * a * c;
  if (a <= 0 || discriminant < 0) return [];

  const root = Math.sqrt(discriminant);

  return [(-b - root) / (2 * a), (-b + root) / (2 * a)].filter(value => value > 1e-12);
};

/**
 * 计算从中心指向目标方向的射线在半椭圆端外轮廓上的局部边界交点
 * @description 端盖有效深度为 `0` 时按矩形边界求解；目标点与中心重合时返回原点 `[0, 0]`
 * @param bounds 节点的最终外接矩形与旋转变换信息
 * @param toward 世界坐标系中的目标方向点
 * @param params 半椭圆端形状参数
 * @returns 局部坐标系下的外轮廓边界交点
 */
export const ellipticCapLocalBoundary = (
  bounds: CenteredBox,
  toward: Position,
  params: EllipticCapShapeParams,
): Position => {
  const direction = worldToLocal(bounds, toward);
  if (Math.hypot(...direction) < 1e-12) return [0, 0];

  const halfWidth = bounds.width / 2;
  const halfHeight = bounds.height / 2;
  const candidates: Array<number> = [];

  const consider = (value: number | undefined): void => {
    if (value !== undefined && Number.isFinite(value) && value > 1e-12) candidates.push(value);
  };

  if (axisOf(params) === 'vertical') {
    const depth = Math.min(capDepthOf(params), halfHeight);
    if (depth === 0) {
      const scale = Math.min(
        direction[0] === 0 ? Number.POSITIVE_INFINITY : halfWidth / Math.abs(direction[0]),
        direction[1] === 0 ? Number.POSITIVE_INFINITY : halfHeight / Math.abs(direction[1]),
      );
      return Number.isFinite(scale) ? [direction[0] * scale, direction[1] * scale] : [0, 0];
    }

    const bodyHalfHeight = halfHeight - depth;
    consider(rayLineParameter(direction, [-halfWidth, -bodyHalfHeight], [-halfWidth, bodyHalfHeight]));
    consider(rayLineParameter(direction, [halfWidth, -bodyHalfHeight], [halfWidth, bodyHalfHeight]));

    for (const centerY of [-bodyHalfHeight, bodyHalfHeight]) {
      for (const parameter of rayEllipseParameters(direction, [0, centerY], halfWidth, depth)) {
        const y = direction[1] * parameter;
        if ((centerY <= 0 && y <= centerY + 1e-9) || (centerY >= 0 && y >= centerY - 1e-9)) consider(parameter);
      }
    }
  } else {
    const depth = Math.min(capDepthOf(params), halfWidth);
    if (depth === 0) {
      const scale = Math.min(
        direction[0] === 0 ? Number.POSITIVE_INFINITY : halfWidth / Math.abs(direction[0]),
        direction[1] === 0 ? Number.POSITIVE_INFINITY : halfHeight / Math.abs(direction[1]),
      );
      return Number.isFinite(scale) ? [direction[0] * scale, direction[1] * scale] : [0, 0];
    }

    const bodyHalfWidth = halfWidth - depth;
    consider(rayLineParameter(direction, [-bodyHalfWidth, -halfHeight], [bodyHalfWidth, -halfHeight]));
    consider(rayLineParameter(direction, [-bodyHalfWidth, halfHeight], [bodyHalfWidth, halfHeight]));

    for (const centerX of [-bodyHalfWidth, bodyHalfWidth]) {
      for (const parameter of rayEllipseParameters(direction, [centerX, 0], depth, halfHeight)) {
        const x = direction[0] * parameter;
        if ((centerX <= 0 && x <= centerX + 1e-9) || (centerX >= 0 && x >= centerX - 1e-9)) consider(parameter);
      }
    }
  }

  const nearest = Math.min(...candidates);

  return Number.isFinite(nearest) ? [direction[0] * nearest, direction[1] * nearest] : [0, 0];
};

/**
 * 生成轴向半椭圆端形状的闭合外轮廓路径命令，并按需追加近端端盖分隔弧
 * @description 当端盖有效深度为 `0` 时退化为闭合矩形路径，此时即便启用分隔弧也不会追加内部弧线
 * @param bounds 节点的最终外接矩形
 * @param params 半椭圆端形状参数
 * @param round 输出坐标与半径的数值舍入函数
 * @param includeDivider 是否在近端端盖（垂直主轴为顶端，水平主轴为左端）追加分隔弧
 * @returns 世界坐标系下的路径命令列表
 */
export const ellipticCapCommands = (
  bounds: CenteredBox,
  params: EllipticCapShapeParams,
  round: (value: number) => number,
  includeDivider: boolean,
): Array<PathCommand> => {
  const halfWidth = bounds.width / 2;
  const halfHeight = bounds.height / 2;
  const point = ([x, y]: Position): Position => [round(bounds.x + x), round(bounds.y + y)];
  if (axisOf(params) === 'vertical') {
    const depth = Math.min(capDepthOf(params), halfHeight);
    if (depth === 0) {
      return [
        { kind: 'move', to: point([-halfWidth, -halfHeight]) },
        { kind: 'line', to: point([halfWidth, -halfHeight]) },
        { kind: 'line', to: point([halfWidth, halfHeight]) },
        { kind: 'line', to: point([-halfWidth, halfHeight]) },
        { kind: 'close' },
      ];
    }

    const bodyHalfHeight = halfHeight - depth;
    const commands: Array<PathCommand> = [
      { kind: 'move', to: point([-halfWidth, -bodyHalfHeight]) },
      {
        kind: 'ellipseArc',
        center: point([0, -bodyHalfHeight]),
        radiusX: round(halfWidth),
        radiusY: round(depth),
        startAngle: 180,
        endAngle: 360,
      },
      { kind: 'line', to: point([halfWidth, bodyHalfHeight]) },
      {
        kind: 'ellipseArc',
        center: point([0, bodyHalfHeight]),
        radiusX: round(halfWidth),
        radiusY: round(depth),
        startAngle: 0,
        endAngle: 180,
      },
      { kind: 'close' },
    ];
    if (includeDivider) {
      commands.push(
        { kind: 'move', to: point([halfWidth, -bodyHalfHeight]) },
        {
          kind: 'ellipseArc',
          center: point([0, -bodyHalfHeight]),
          radiusX: round(halfWidth),
          radiusY: round(depth),
          startAngle: 0,
          endAngle: 180,
        },
      );
    }

    return commands;
  }

  const depth = Math.min(capDepthOf(params), halfWidth);
  if (depth === 0) {
    return [
      { kind: 'move', to: point([-halfWidth, -halfHeight]) },
      { kind: 'line', to: point([halfWidth, -halfHeight]) },
      { kind: 'line', to: point([halfWidth, halfHeight]) },
      { kind: 'line', to: point([-halfWidth, halfHeight]) },
      { kind: 'close' },
    ];
  }

  const bodyHalfWidth = halfWidth - depth;
  const commands: Array<PathCommand> = [
    { kind: 'move', to: point([-bodyHalfWidth, -halfHeight]) },
    {
      kind: 'ellipseArc',
      center: point([-bodyHalfWidth, 0]),
      radiusX: round(depth),
      radiusY: round(halfHeight),
      startAngle: 270,
      endAngle: 90,
      counterClockwise: true,
    },
    { kind: 'line', to: point([bodyHalfWidth, halfHeight]) },
    {
      kind: 'ellipseArc',
      center: point([bodyHalfWidth, 0]),
      radiusX: round(depth),
      radiusY: round(halfHeight),
      startAngle: 90,
      endAngle: -90,
      counterClockwise: true,
    },
    { kind: 'close' },
  ];
  if (includeDivider) {
    commands.push(
      { kind: 'move', to: point([-bodyHalfWidth, halfHeight]) },
      {
        kind: 'ellipseArc',
        center: point([-bodyHalfWidth, 0]),
        radiusX: round(depth),
        radiusY: round(halfHeight),
        startAngle: 90,
        endAngle: 270,
        counterClockwise: true,
      },
    );
  }

  return commands;
};

/**
 * 计算可容纳指定内容矩形的轴向半椭圆端外接半轴
 * @description 沿主轴方向在内容半轴基础上增加单个端盖深度，使两端半椭圆端盖完整位于内容区域之外
 * @param innerHalfWidth 内容区域的半宽
 * @param innerHalfHeight 内容区域的半高
 * @param params 半椭圆端形状参数
 * @returns 外接矩形的半宽与半高
 */
export const circumscribeEllipticCaps = (
  innerHalfWidth: number,
  innerHalfHeight: number,
  params: EllipticCapShapeParams,
): Readonly<{ halfWidth: number; halfHeight: number }> =>
  axisOf(params) === 'vertical'
    ? { halfWidth: innerHalfWidth, halfHeight: innerHalfHeight + capDepthOf(params) }
    : { halfWidth: innerHalfWidth + capDepthOf(params), halfHeight: innerHalfHeight };

/**
 * 按面积缩放比例调整显式提供的端盖深度
 * @description 未显式指定 `capDepth` 时保持缺省状态，交由默认深度生效
 * @param params 原始半椭圆端形状参数
 * @param scaleX 横向缩放比例
 * @param scaleY 纵向缩放比例
 * @returns 缩放后的参数对象
 */
export const scaleEllipticCapParams = (
  params: EllipticCapShapeParams,
  scaleX: number,
  scaleY: number,
): EllipticCapShapeParams => ({
  ...params,
  ...(params.capDepth === undefined ? {} : { capDepth: params.capDepth * Math.sqrt(scaleX * scaleY) }),
});
