import type { PathCommand } from '@retikz/core';
import { bendControlPoints, outInControlPoints, resolvePathLabelPlacement, samplePathRoute } from '@retikz/core';
import type { BoundsRect, CurveSegment, Position } from '@retikz/math';
import { applyAffine, boundsOf, boundsToRect, cornersOfBounds, curve, rectToBounds } from '@retikz/math';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import type { FlowLayoutElementOutput, FlowLayoutSize } from '../../contract';
import type {
  FlowBendRoute,
  FlowBezierRoute,
  FlowLayoutRoute,
  FlowSmoothRoute,
  InputFlowLayoutComputation,
  InputFlowLayoutElement,
  InputFlowLayoutRelation,
} from '../../contract';
import { doFlowBoundsOverlap, findFlowCurveObstacleIntervals, getFlowCurveBounds } from '../../shared/geometry';

/**
 * 复用 Core 弯曲控制点公式将 `FlowBendRoute` 转换为三次贝塞尔曲线段
 *
 * @param route 已确定参数的弯曲参考路线
 * @returns 对应的三次贝塞尔 `CurveSegment`
 */
export const createFlowBendCurve = (route: FlowBendRoute): CurveSegment => {
  const from: Position = [...route.points[0]],
    to: Position = [...route.points[1]];
  const [control1, control2] =
    'outAngle' in route
      ? outInControlPoints(from, to, route.outAngle, route.inAngle, route.looseness)
      : bendControlPoints(from, to, route.bendDirection, route.bendAngle);

  return { kind: 'cubicBezier', from, to, control1, control2 };
};

/**
 * 将数值贝塞尔参考路线转换为 Math `CurveSegment` 以便复用曲线求值与相交检测
 *
 * @param route 二次或三次贝塞尔参考路线
 * @returns 对应的 `CurveSegment`
 */
export const createFlowBezierCurve = (route: FlowBezierRoute): CurveSegment =>
  route.kind === 'curve'
    ? { kind: 'quadraticBezier', from: [...route.points[0]], to: [...route.points[1]], control: [...route.control] }
    : {
        kind: 'cubicBezier',
        from: [...route.points[0]],
        to: [...route.points[1]],
        control1: [...route.control1],
        control2: [...route.control2],
      };

/**
 * 收集单条关系路由寻优时需参与避让的障碍包围盒（排除不可见布局容器及起止端点的祖先分组外框）
 *
 * @param input 布局计算输入（含元素树与叶节点外边距）
 * @param elementLayouts 全部元素的根坐标系布局矩形
 * @param relation 待评估的关系输入
 * @returns 障碍元素标识与含外边距包围盒列表
 */
export const flowRelationObstacles = (
  input: InputFlowLayoutComputation,
  elementLayouts: ReadonlyArray<FlowLayoutElementOutput>,
  relation: InputFlowLayoutRelation,
): Array<Readonly<{ id: string; bounds: BoundsRect }>> => {
  const bounds = new Map(elementLayouts.map(element => [element.id, element.bounds]));
  const ancestors = new Set<string>();

  const visitAncestors = (elements: ReadonlyArray<InputFlowLayoutElement>, path: ReadonlyArray<string>): void => {
    for (const element of elements) {
      if (element.id === relation.source.id || element.id === relation.target.id)
        for (const id of path) ancestors.add(id);
      if (element.kind !== 'leaf') visitAncestors(element.elements, [...path, element.id]);
    }
  };

  visitAncestors(input.elements, []);
  const collect = (
    elements: ReadonlyArray<InputFlowLayoutElement>,
  ): Array<Readonly<{ id: string; bounds: BoundsRect }>> =>
    elements.flatMap(element => {
      const box = bounds.get(element.id)!;
      const obstacle =
        element.kind === 'leaf'
          ? {
              x: box.x - element.margin.left,
              y: box.y - element.margin.top,
              width: box.width + element.margin.left + element.margin.right,
              height: box.height + element.margin.top + element.margin.bottom,
            }
          : { ...box };

      return [
        ...(element.kind === 'layout' || ancestors.has(element.id) ? [] : [{ id: element.id, bounds: obstacle }]),
        ...(element.kind === 'leaf' ? [] : collect(element.elements)),
      ];
    });

  return collect(input.elements);
};

/**
 * 检测穿点样条各曲线段与障碍物的接触情况，跨段合并连续接触区间后忽略首尾端点自身的连接区
 *
 * @param route 已解析点列的穿点样条参考路线
 * @param relation 对应的关系输入
 * @param obstacles 障碍元素列表
 * @returns 与样条发生非端点碰撞的障碍元素 `id` 列表
 */
export const flowSmoothConflicts = (
  route: FlowSmoothRoute,
  relation: InputFlowLayoutRelation,
  obstacles: ReturnType<typeof flowRelationObstacles>,
): Array<string> => {
  const segments = curve.catmullRomToCubic(
    route.points.map(point => [...point]),
    route.tension,
  );
  return obstacles
    .filter(obstacle => {
      const intervals: Array<[number, number]> = [];

      for (const [index, segment] of segments.entries()) {
        for (const [start, end] of findFlowCurveObstacleIntervals(
          { kind: 'cubicBezier', from: index === 0 ? [...route.points[0]] : segments[index - 1].to, ...segment },
          obstacle.bounds,
        )) {
          const previous = intervals.at(-1);
          if (previous?.[1] === index + start) previous[1] = index + end;
          else intervals.push([index + start, index + end]);
        }
      }

      return intervals.some(
        ([start, end]) =>
          !(obstacle.id === relation.source.id && start === 0) &&
          !(obstacle.id === relation.target.id && end === segments.length),
      );
    })
    .map(obstacle => obstacle.id);
};

/** 将参考路线转换为 Core 路径命令序列，供采样与标签定位复用 */
const routeCommands = (route: FlowLayoutRoute): Array<PathCommand> => {
  const commands: Array<PathCommand> = [{ kind: 'move', to: [...route.points[0]] }];
  if (route.kind === 'smooth') {
    for (const segment of curve.catmullRomToCubic(
      route.points.map(point => [...point]),
      route.tension,
    ))
      commands.push({ kind: 'cubic', control1: segment.control1, control2: segment.control2, to: segment.to });
  } else if (route.kind === 'bend') {
    const segment = createFlowBendCurve(route);
    if (segment.kind === 'cubicBezier')
      commands.push({ kind: 'cubic', control1: segment.control1, control2: segment.control2, to: segment.to });
  } else if (route.kind === 'curve')
    commands.push({ kind: 'quad', control: [...route.control], to: [...route.points[1]] });
  else if (route.kind === 'cubic')
    commands.push({
      kind: 'cubic',
      control1: [...route.control1],
      control2: [...route.control2],
      to: [...route.points[1]],
    });
  else for (const point of route.points.slice(1)) commands.push({ kind: 'line', to: [...point] });

  return commands;
};

/**
 * 计算折线中点处的紧凑关系标签预留矩形
 *
 * @param points 折线顶点序列
 * @param size 测量得到的标签宽高
 * @returns Flow 根坐标系下的标签预留矩形
 */
export const compactRouteLabelBounds = (
  points: ReadonlyArray<Readonly<Position>>,
  size: FlowLayoutSize,
): Readonly<BoundsRect> => {
  const lengths = points.slice(1).map((point, index) => {
    const previous = points[index];
    return Math.abs(point[0] - previous[0]) + Math.abs(point[1] - previous[1]);
  });
  const midpoint = lengths.reduce((total, length) => total + length, 0) / 2;
  let travelled = 0;
  let selectedIndex = 0;

  for (const [index, length] of lengths.entries()) {
    if (travelled + length >= midpoint) {
      selectedIndex = index;
      break;
    }

    travelled += length;
  }

  const source = points[selectedIndex] ?? [0, 0];
  const target = points[selectedIndex + 1] ?? source;
  const length = lengths[selectedIndex] ?? 0;
  const ratio = length === 0 ? 0 : (midpoint - travelled) / length;
  const horizontal = source[1] === target[1];
  const centerX = source[0] + (target[0] - source[0]) * ratio;
  const centerY = source[1] + (target[1] - source[1]) * ratio;
  const gap = 4;

  return {
    x: centerX - size.width / 2 + (horizontal ? 0 : gap),
    y: centerY - size.height / 2 - (horizontal ? gap : 0),
    width: size.width,
    height: size.height,
  };
};

/**
 * 基于参考路线与标签定位参数估算关系标签的预留矩形（倾斜标签返回旋转后的轴对齐包围盒）
 *
 * @param route 关系的参考路线
 * @param relation 包含标签测量尺寸与可选定位配置的关系输入
 * @returns Flow 根坐标系下的标签预留矩形；无标签或路线无法采样时返回 `undefined`
 */
export const flowRouteLabelBounds = (
  route: FlowLayoutRoute,
  relation: InputFlowLayoutRelation,
): BoundsRect | undefined => {
  if (relation.labelSize === undefined) return undefined;

  if (route.kind === 'orthogonal' && relation.labelPlacement === undefined)
    return compactRouteLabelBounds(route.points, relation.labelSize);
  const placement = resolvePathLabelPlacement(relation.labelPlacement ?? {}, true);
  const sample = samplePathRoute(
    routeCommands(route),
    'cornerRadius' in route ? route.cornerRadius : 0,
    placement.position,
  );
  if (sample === undefined) return undefined;

  const { width, height } = relation.labelSize;
  const distance = placement.distance;
  const [x, y] = sample.point;
  const rectangle = { x: x - width / 2, y: y - height / 2, width, height };
  if (placement.side === 'top') rectangle.y = y - distance - height;
  if (placement.side === 'bottom') rectangle.y = y + distance;
  if (placement.side === 'left') rectangle.x = x - distance - width;
  if (placement.side === 'right') rectangle.x = x + distance;
  if (!placement.sloped) return rectangle;

  const angle = Math.atan2(sample.tangent[1], sample.tangent[0]);
  const cosine = Math.cos(angle),
    sine = Math.sin(angle);
  const corners = cornersOfBounds(rectToBounds(rectangle)).map(point =>
    applyAffine([cosine, sine, -sine, cosine, x - cosine * x + sine * y, y - sine * x - cosine * y], point),
  );

  return boundsToRect(boundsOf(corners)!);
};

/**
 * 按碰撞障碍数量与累计接触参数跨度为一条弯曲候选路线评分
 *
 * @param route 候选弯曲参考路线
 * @param relation 对应的关系输入
 * @param obstacles 障碍元素列表
 * @returns `[冲突障碍数, 累计接触参数跨度]` 二元组
 */
export const scoreFlowBendNodes = (
  route: FlowBendRoute,
  relation: InputFlowLayoutRelation,
  obstacles: ReturnType<typeof flowRelationObstacles>,
): readonly [number, number] => {
  const segment = createFlowBendCurve(route);
  const bounds = getFlowCurveBounds(segment);
  let count = 0,
    span = 0;

  for (const obstacle of obstacles) {
    // 先用包围盒粗筛，命中后再进入曲线二分细分检测
    if (!doFlowBoundsOverlap(bounds, obstacle.bounds)) continue;

    const intervals = findFlowCurveObstacleIntervals(
      segment,
      obstacle.bounds,
      obstacle.id === relation.source.id,
      obstacle.id === relation.target.id,
    );
    if (intervals.length > 0) count += 1;
    span += intervals.reduce((total, [start, end]) => total + end - start, 0);
  }

  return [count, span];
};

/**
 * 将弯曲参考几何计算失败包装为可定位至原始关系的 `RetikzDiagramError` 并抛出
 *
 * @param relationIndex 关系在输入中的索引
 * @param relation 对应的关系输入
 * @param cause 底层 Core 抛出的原始异常
 */
export const flowBendGeometryFailure = (
  relationIndex: number,
  relation: InputFlowLayoutRelation,
  cause: unknown,
): never => {
  throw new RetikzDiagramError({
    code: RetikzDiagramErrorCode.FlowMaterializationFailed,
    message: 'Flow bend reference geometry could not be materialized through Core.',
    details: {
      stage: 'materialize',
      path: ['relations', relationIndex],
      relatedIds: [relation.source.id, relation.target.id],
    },
    cause,
  });
};
