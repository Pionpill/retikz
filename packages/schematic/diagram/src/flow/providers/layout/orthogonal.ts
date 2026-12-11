import type { BoundsRect, Position } from '@retikz/math';
import { DEFAULT_EPSILON } from '@retikz/math';

import type { FlowLayoutElementOutput, InputFlowLayoutElement } from '../../contract';
import type {
  FlowLayoutExecutionContext,
  CanonicalFlowLayoutOptions,
  InputFlowLayoutComputation,
  FlowLayoutRoute,
  InputFlowLayoutRelation,
} from '../../contract';
import { doFlowBoundsOverlap } from '../../shared/geometry';
import type { FlowRelationEndpoints } from './endpoints';
import { resolveFlowEndpointPosition } from './endpoints';
import type { flowRelationObstacles } from './geometry';
import { flowRouteLabelBounds } from './geometry';

/** 正交参考路线类型别名 */
export type OrthogonalRoute = Extract<FlowLayoutRoute, { kind: 'orthogonal' }>;

/**
 * 依据共同作用域的主方向、端点间隙与平行关系偏移生成正交候选路线；坐标对齐的两端点直接返回直线，回边走外侧通道
 *
 * @param input 布局计算输入
 * @param elements 全部元素的根坐标系布局矩形
 * @param relationIndex 当前关系在输入中的索引
 * @param endpoints 已分配的起止端点目标
 * @param context 可选的布局执行上下文
 * @returns 按优先级排序的候选正交路线列表
 */
export const createFlowOrthogonalCandidates = (
  input: InputFlowLayoutComputation,
  elements: ReadonlyArray<FlowLayoutElementOutput>,
  relationIndex: number,
  endpoints?: FlowRelationEndpoints,
  context?: FlowLayoutExecutionContext,
): Array<OrthogonalRoute> => {
  const relation = input.relations[relationIndex];
  if (relation.routing.kind !== 'orthogonal') return [];

  const routing = relation.routing;
  const bounds = new Map(elements.map(element => [element.id, element.bounds]));
  const sourceBounds = bounds.get(relation.source.id)!,
    targetBounds = bounds.get(relation.target.id)!;
  const source: Position = [
    ...resolveFlowEndpointPosition(endpoints?.source ?? { id: relation.source.id }, elements, context, {
      relationIndex,
      end: 'source',
    }),
  ];
  const target: Position = [
    ...resolveFlowEndpointPosition(endpoints?.target ?? { id: relation.target.id }, elements, context, {
      relationIndex,
      end: 'target',
    }),
  ];
  const route = (points: Array<Position>): OrthogonalRoute => ({
    ...routing,
    kind: 'orthogonal',
    cornerRadius: routing.cornerRadius,
    points: points.filter(
      (point, index) => index === 0 || point[0] !== points[index - 1][0] || point[1] !== points[index - 1][1],
    ),
  });
  if (source[0] === target[0] || source[1] === target[1]) return [route([source, target])];

  const paths = new Map<string, Array<CanonicalFlowLayoutOptions>>();

  const visit = (items: ReadonlyArray<InputFlowLayoutElement>, ancestors: Array<CanonicalFlowLayoutOptions>): void => {
    for (const item of items) {
      paths.set(item.id, ancestors);
      if (item.kind !== 'leaf') visit(item.elements, [...ancestors, item.layout]);
    }
  };

  visit(input.elements, []);
  let layout = input.layout;
  const sourcePath = paths.get(relation.source.id) ?? [],
    targetPath = paths.get(relation.target.id) ?? [];

  for (
    let index = 0;
    index < Math.min(sourcePath.length, targetPath.length) && sourcePath[index] === targetPath[index];
    index++
  )
    layout = sourcePath[index];

  const horizontal = layout.direction === 'right' || layout.direction === 'left';
  const axis = horizontal ? 0 : 1;
  const sign = layout.direction === 'right' || layout.direction === 'down' ? 1 : -1;
  const order = relation.direction === 'reverse' ? -1 : 1;
  const feedback =
    relation.direction !== 'none' && relation.direction !== 'both' && (target[axis] - source[axis]) * sign * order <= 0;
  const pair = input.relations
    .map((other, index) => ({ other, index }))
    .filter(
      ({ other }) =>
        (other.source.id === relation.source.id && other.target.id === relation.target.id) ||
        (other.source.id === relation.target.id && other.target.id === relation.source.id),
    );
  const laneOffset = (pair.findIndex(entry => entry.index === relationIndex) - (pair.length - 1) / 2) * 12;
  const position = (middle: number): OrthogonalRoute =>
    route(
      horizontal
        ? [source, [middle, source[1]], [middle, target[1]], target]
        : [source, [source[0], middle], [target[0], middle], target],
    );
  if (feedback) {
    const extrema = elements.map(element =>
      horizontal
        ? sign > 0
          ? element.bounds.x + element.bounds.width
          : element.bounds.x
        : sign > 0
          ? element.bounds.y + element.bounds.height
          : element.bounds.y,
    );
    return [
      position(
        (sign > 0 ? Math.max(0, ...extrema) : Math.min(0, ...extrema)) +
          sign * (layout.rankGap / 2 + Math.abs(laneOffset)),
      ),
    ];
  }

  const authoredSign = target[axis] > source[axis] ? 1 : -1;
  const sourceSize = horizontal ? sourceBounds.width : sourceBounds.height,
    targetSize = horizontal ? targetBounds.width : targetBounds.height;
  let start = source[axis] + (authoredSign * sourceSize) / 2,
    end = target[axis] - (authoredSign * targetSize) / 2;
  const separated = (end - start) * authoredSign >= 0;
  if (!separated) {
    start = source[axis];
    end = target[axis];
  }

  return (relation.routing.turnPosition === undefined ? [0.5, 0.25, 0.75] : [relation.routing.turnPosition]).map(
    fraction => {
      const middle = start + (end - start) * fraction + laneOffset;
      return position(separated ? Math.min(Math.max(start, end), Math.max(Math.min(start, end), middle)) : middle);
    },
  );
};

/** 计算轴对齐折线与障碍矩形相交的连续路径长度区间，并忽略起止端点自身连接区 */
const obstacleIntervals = (
  points: ReadonlyArray<Readonly<Position>>,
  box: Readonly<BoundsRect>,
  exemptStart = false,
  exemptEnd = false,
): Array<readonly [number, number]> => {
  const intervals: Array<[number, number]> = [];
  let travelled = 0;

  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1],
      to = points[index],
      horizontal = from[1] === to[1],
      axis = horizontal ? 0 : 1;
    const length = Math.abs(to[axis] - from[axis]);
    if (length === 0) continue;

    const fixed = horizontal ? from[1] : from[0],
      fixedMin = horizontal ? box.y : box.x,
      fixedMax = fixedMin + (horizontal ? box.height : box.width);
    const lower = horizontal ? box.x : box.y,
      upper = lower + (horizontal ? box.width : box.height);
    const low = Math.max(Math.min(from[axis], to[axis]), lower),
      high = Math.min(Math.max(from[axis], to[axis]), upper);
    if (fixed >= fixedMin - DEFAULT_EPSILON && fixed <= fixedMax + DEFAULT_EPSILON && low <= high + DEFAULT_EPSILON) {
      const first = to[axis] > from[axis] ? low : high,
        last = to[axis] > from[axis] ? high : low;
      const start = travelled + Math.abs(first - from[axis]),
        end = travelled + Math.abs(last - from[axis]);
      const previous = intervals.at(-1);
      if (previous && Math.abs(previous[1] - start) <= DEFAULT_EPSILON) previous[1] = end;
      else intervals.push([start, end]);
    }

    travelled += length;
  }

  return intervals.filter(
    ([start, end]) =>
      !(exemptStart && start <= DEFAULT_EPSILON) && !(exemptEnd && Math.abs(end - travelled) <= DEFAULT_EPSILON),
  );
};

/**
 * 按冲突障碍数、累计穿越长度与标签冲突数为一条正交候选路线评分
 *
 * @param route 候选正交参考路线
 * @param relation 对应的关系输入
 * @param obstacles 障碍元素列表
 * @param labels 需参与避让的其他关系标签列表
 * @returns 三元评分元组及该路线的标签预留框
 */
export const evaluateFlowOrthogonalConflicts = (
  route: OrthogonalRoute,
  relation: InputFlowLayoutRelation,
  obstacles: ReturnType<typeof flowRelationObstacles>,
  labels: ReadonlyArray<Readonly<{ bounds: Readonly<BoundsRect> }>>,
) => {
  let nodes = 0,
    penetration = 0,
    labelConflicts = 0;
  const labelBounds = flowRouteLabelBounds(route, relation);

  for (const obstacle of obstacles) {
    const intervals = obstacleIntervals(
      route.points,
      obstacle.bounds,
      obstacle.id === relation.source.id,
      obstacle.id === relation.target.id,
    );
    if (intervals.length > 0) nodes++;
    penetration += intervals.reduce((total, [start, end]) => total + end - start, 0);
    if (labelBounds && doFlowBoundsOverlap(labelBounds, obstacle.bounds)) labelConflicts++;
  }

  for (const label of labels) {
    if (obstacleIntervals(route.points, label.bounds).length > 0) labelConflicts++;
    if (labelBounds && doFlowBoundsOverlap(labelBounds, label.bounds)) labelConflicts++;
  }

  return { score: [nodes, penetration, labelConflicts] as const, labelBounds };
};
