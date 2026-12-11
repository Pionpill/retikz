import type { ScenePrimitive, ShapeAnchorName } from '@retikz/core';
import {
  CenterAnchor,
  boundaryFromContour,
  contourCommands,
  contourToPathCommands,
  contourToPathPrimitive,
  isDirectionalAnchor,
  pointsConnectionEnvelope,
  rect,
} from '@retikz/core';
import { localToWorld, verticesToSegments } from '@retikz/math';
import type { CenteredBox, Position } from '@retikz/math';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../../errors';

/** 形状外接矩形的半宽与半高 */
type ShapeHalfAxes = {
  /** 形状外接矩形的半宽 */
  halfWidth: number;
  /** 形状外接矩形的半高 */
  halfHeight: number;
};

/** 根据最终外接半宽与半高生成闭合多边形局部顶点的函数签名 */
type PolygonVertices = (halfWidth: number, halfHeight: number) => Array<Position>;

/**
 * 抛出几何非法异常，用于中断非有限数值产生的外接尺寸计算
 *
 * @param shape 触发错误的形状名称
 * @param details 附加到异常上的诊断数据
 * @throws {RetikzExtensionError} 始终抛出 `GeometryInvalid` 异常
 */
const invalidGeometry = (shape: string, details: Readonly<Record<string, unknown>>): never => {
  throw new RetikzExtensionError({
    code: RetikzExtensionErrorCode.GeometryInvalid,
    message: `${shape}: derived geometry must be finite.`,
    details: { ...details, shape },
  });
};

/**
 * 校验外接半轴及全部顶点坐标均为有限数值
 *
 * @param shape 形状名称
 * @param halfAxes 待校验的外接矩形半轴
 * @param vertices 待校验的多边形顶点列表
 * @throws {RetikzExtensionError} 当半轴或任意顶点坐标非有限数值时抛出
 */
const assertFiniteGeometry = (shape: string, halfAxes: ShapeHalfAxes, vertices: ReadonlyArray<Position>): void => {
  if (
    !Number.isFinite(halfAxes.halfWidth) ||
    !Number.isFinite(halfAxes.halfHeight) ||
    vertices.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y))
  ) {
    invalidGeometry(shape, halfAxes);
  }
};

/**
 * 判断应用圆角后的多边形轮廓是否完整包含内容矩形的四个角点
 *
 * @param shape 形状名称
 * @param innerHalfWidth 内容区域的半宽
 * @param innerHalfHeight 内容区域的半高
 * @param halfAxes 候选外接矩形半轴
 * @param cornerRadius 拐角圆角半径
 * @param verticesFor 按外接半轴生成多边形顶点的函数
 * @returns 内容矩形四角均位于圆角轮廓内部或边界上时返回 `true`
 */
const containsContentCorners = (
  shape: string,
  innerHalfWidth: number,
  innerHalfHeight: number,
  halfAxes: ShapeHalfAxes,
  cornerRadius: number,
  verticesFor: PolygonVertices,
): boolean => {
  const vertices = verticesFor(halfAxes.halfWidth, halfAxes.halfHeight);
  assertFiniteGeometry(shape, halfAxes, vertices);
  const segments = verticesToSegments(vertices);
  const corners: Array<Position> = [
    [-innerHalfWidth, -innerHalfHeight],
    [innerHalfWidth, -innerHalfHeight],
    [innerHalfWidth, innerHalfHeight],
    [-innerHalfWidth, innerHalfHeight],
  ];

  return corners.every(corner => {
    const requiredDistance = Math.hypot(...corner);
    if (requiredDistance === 0) return true;

    const hit = boundaryFromContour(segments, cornerRadius, [0, 0], corner);

    return hit !== undefined && Math.hypot(...hit) >= requiredDistance - 1e-9;
  });
};

/**
 * 将尖角外接半轴按比例扩张到能够完整容纳内容矩形的最小圆角外接半轴
 *
 * 当 `cornerRadius` 未设置、非正，或尖角外接尺寸在应用圆角后已能覆盖内容矩形四角时，直接返回 `sharpHalfAxes`；
 * 否则通过倍增上界与二分搜索求解最小等比扩张系数
 *
 * @param shape 形状名称，用于构造诊断错误
 * @param innerHalfWidth 内容区域的半宽
 * @param innerHalfHeight 内容区域的半高
 * @param sharpHalfAxes 未加圆角时的外接半轴
 * @param cornerRadius 可选的统一拐角圆角半径
 * @param verticesFor 按外接半轴生成多边形局部顶点的函数
 * @returns 能完整包含内容区域的圆角外接半轴
 * @throws {RetikzExtensionError} 当派生顶点非法或扩张上界溢出为非有限值时抛出
 */
export const circumscribeRoundedPolygon = (
  shape: string,
  innerHalfWidth: number,
  innerHalfHeight: number,
  sharpHalfAxes: ShapeHalfAxes,
  cornerRadius: number | undefined,
  verticesFor: PolygonVertices,
): ShapeHalfAxes => {
  const sharpVertices = verticesFor(sharpHalfAxes.halfWidth, sharpHalfAxes.halfHeight);
  assertFiniteGeometry(shape, sharpHalfAxes, sharpVertices);
  if (cornerRadius === undefined || cornerRadius <= 0) return sharpHalfAxes;

  const atScale = (scale: number): ShapeHalfAxes => ({
    halfWidth: sharpHalfAxes.halfWidth * scale,
    halfHeight: sharpHalfAxes.halfHeight * scale,
  });
  if (containsContentCorners(shape, innerHalfWidth, innerHalfHeight, sharpHalfAxes, cornerRadius, verticesFor)) {
    return sharpHalfAxes;
  }

  let lower = 1;
  let upper = 2;

  while (
    Number.isFinite(upper) &&
    !containsContentCorners(shape, innerHalfWidth, innerHalfHeight, atScale(upper), cornerRadius, verticesFor)
  ) {
    lower = upper;
    upper *= 2;
  }

  if (!Number.isFinite(upper)) invalidGeometry(shape, { ...sharpHalfAxes, cornerRadius });

  for (let iteration = 0; iteration < 48; iteration += 1) {
    const middle = (lower + upper) / 2;
    if (containsContentCorners(shape, innerHalfWidth, innerHalfHeight, atScale(middle), cornerRadius, verticesFor)) {
      upper = middle;
    } else {
      lower = middle;
    }
  }

  return atScale(upper);
};

/**
 * 将多边形局部顶点按节点包围盒与旋转变换映射到世界坐标系
 *
 * @param bounds 节点的中心包围盒与旋转变换信息
 * @param verticesFor 按外接半轴生成多边形局部顶点的函数
 * @returns 世界坐标系下的闭合多边形顶点数组
 */
const polygonWorldVertices = (bounds: CenteredBox, verticesFor: PolygonVertices): Array<Position> =>
  verticesFor(bounds.width / 2, bounds.height / 2).map(vertex => localToWorld(bounds, vertex));

/**
 * 计算从节点中心指向目标点的射线与多边形（含可选圆角）轮廓的交点
 *
 * @param bounds 节点的中心包围盒与旋转变换信息
 * @param toward 世界坐标系中的目标方向点
 * @param cornerRadius 可选的统一拐角圆角半径
 * @param verticesFor 按外接半轴生成多边形局部顶点的函数
 * @returns 世界坐标系下的轮廓边界点，未求得交点时回退到节点中心
 */
export const polygonBoundaryPoint = (
  bounds: CenteredBox,
  toward: Position,
  cornerRadius: number | undefined,
  verticesFor: PolygonVertices,
): Position => {
  const center: Position = [bounds.x, bounds.y];
  return (
    boundaryFromContour(verticesToSegments(polygonWorldVertices(bounds, verticesFor)), cornerRadius, center, toward) ??
    center
  );
};

/**
 * 解析多边形外接矩形的标准八方向锚点
 *
 * 中心锚点与非标准方向名称返回 `undefined`，交由 Core 默认逻辑处理
 *
 * @param bounds 节点的中心包围盒与旋转变换信息
 * @param name 请求的锚点名称
 * @returns 世界坐标系下的锚点坐标，不支持时返回 `undefined`
 */
export const polygonAnchor = (bounds: CenteredBox, name: ShapeAnchorName): Position | undefined => {
  if (name === CenterAnchor.Center) return undefined;
  return isDirectionalAnchor(name) ? rect.anchor(bounds, name) : undefined;
};

/**
 * 根据多边形局部顶点计算指定几何类型的规则连接包络半轴
 *
 * @param bounds 节点的中心包围盒
 * @param kind 连接包络几何类型
 * @param verticesFor 按外接半轴生成多边形局部顶点的函数
 * @returns 包络矩形或椭圆的半宽与半高
 */
export const polygonConnectionEnvelope = (
  bounds: CenteredBox,
  kind: 'circle' | 'ellipse' | 'rectangle',
  verticesFor: PolygonVertices,
): { halfWidth: number; halfHeight: number } =>
  pointsConnectionEnvelope(verticesFor(bounds.width / 2, bounds.height / 2), kind);

/**
 * 发射与边界求解共享同一套顶点与圆角语义的闭合多边形路径图元
 *
 * @param bounds 节点的中心包围盒与旋转变换信息
 * @param style 路径样式配置
 * @param round 输出坐标的数值舍入函数
 * @param cornerRadius 可选的统一拐角圆角半径
 * @param verticesFor 按外接半轴生成多边形局部顶点的函数
 * @returns 仅包含单条多边形路径图元的可迭代结果
 */
export const emitPolygon = function* (
  bounds: CenteredBox,
  style: Parameters<typeof contourToPathPrimitive>[1],
  round: (value: number) => number,
  cornerRadius: number | undefined,
  verticesFor: PolygonVertices,
): Iterable<ScenePrimitive> {
  const commands = contourToPathCommands(
    contourCommands(verticesToSegments(polygonWorldVertices(bounds, verticesFor)), cornerRadius),
    round,
  );
  yield contourToPathPrimitive(commands, style);
};
