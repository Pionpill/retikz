import type { Position } from '@retikz/math';
import { DEFAULT_EPSILON } from '@retikz/math';

import type {
  CanonicalFlowLayoutOptions,
  FlowBendRoute,
  FlowLayoutElementOutput,
  FlowLayoutExecutionContext,
  FlowLayoutRelationOutput,
  FlowLayoutRoute,
  InputFlowLayoutComputation,
  InputFlowLayoutElement,
  InputFlowLayoutRelation,
} from '../../contract';
import { FlowRoutingKind } from '../../shared';
import { FLOW_BEND_ANGLES, doFlowBoundsOverlap, findFlowCurveObstacleIntervals } from '../../shared/geometry';
import {
  createFlowBezierBaseline,
  flowPriorLabelReservations,
  isFlowAutomaticRouting,
  selectFlowBezierRoute,
} from './bezier';
import { allocateFlowEndpoints, resolveFlowEndpointPosition } from './endpoints';
import {
  createFlowBendCurve,
  flowBendGeometryFailure,
  flowRelationObstacles,
  flowRouteLabelBounds,
  compactRouteLabelBounds,
  scoreFlowBendNodes,
} from './geometry';
import type { OrthogonalRoute } from './orthogonal';
import { createFlowOrthogonalCandidates, evaluateFlowOrthogonalConflicts } from './orthogonal';

type RoutingIndex = Readonly<{
  scopes: ReadonlyMap<string, ReadonlyArray<string>>;
  layouts: ReadonlyMap<string, CanonicalFlowLayoutOptions>;
}>;

const buildRoutingIndex = (elements: ReadonlyArray<InputFlowLayoutElement>): RoutingIndex => {
  const scopes = new Map<string, ReadonlyArray<string>>();
  const layouts = new Map<string, CanonicalFlowLayoutOptions>();

  const visit = (items: ReadonlyArray<InputFlowLayoutElement>, ancestors: ReadonlyArray<string>): void => {
    for (const item of items) {
      scopes.set(item.id, ancestors);
      if (item.kind !== 'leaf') {
        layouts.set(item.id, item.layout);
        visit(item.elements, [...ancestors, item.id]);
      }
    }
  };

  visit(elements, []);

  return { scopes, layouts };
};

const commonScope = (source: ReadonlyArray<string>, target: ReadonlyArray<string>): string | undefined => {
  let result: string | undefined;

  for (let index = 0; index < Math.min(source.length, target.length); index += 1) {
    if (source[index] !== target[index]) break;
    result = source[index];
  }

  return result;
};

const collapsePoints = (points: ReadonlyArray<Readonly<Position>>): ReadonlyArray<Readonly<Position>> =>
  points.filter(
    (point, index) => index === 0 || point[0] !== points[index - 1]?.[0] || point[1] !== points[index - 1]?.[1],
  );

/** 基于完整的根局部元素边界计算关系路线和标签预留，不改变输入或元素位置
 * @param input 已测量的布局输入，关系输出保持输入顺序
 * @param elements 全部元素的最终根局部边界，与布局返回的元素一致
 * @param context 布局执行上下文，解析 smooth 经过点时必需
 * @returns 按输入关系顺序排列的路由输出，由调用方与元素一起返回并接受布局输出校验
 */
export const routeFlowRelations = (
  input: InputFlowLayoutComputation,
  elements: ReadonlyArray<FlowLayoutElementOutput>,
  context?: FlowLayoutExecutionContext,
): ReadonlyArray<FlowLayoutRelationOutput> => {
  const endpoints = allocateFlowEndpoints(input, elements, context);
  const bounds = new Map(elements.map(element => [element.id, element.bounds]));
  const index = buildRoutingIndex(input.elements);
  const orthogonalCandidates = new Map<number, Array<OrthogonalRoute>>();
  const routed: Array<Omit<FlowLayoutRelationOutput, 'source' | 'target'>> = input.relations.map(
    (relation, relationIndex) => {
      const sourceBounds = bounds.get(relation.source.id);
      const targetBounds = bounds.get(relation.target.id);
      if (sourceBounds === undefined || targetBounds === undefined) {
        return { route: { kind: 'straight', points: [] } };
      }

      if (relation.routing.kind === 'smooth') {
        if (context === undefined) return flowBendGeometryFailure(relationIndex, relation, undefined);

        const route: FlowLayoutRoute = {
          kind: 'smooth',
          tension: relation.routing.tension,
          points: context.resolveRoutePoints({
            elements,
            source: endpoints[relationIndex].source,
            target: endpoints[relationIndex].target,
            points: relation.routing.points,
          }),
        };
        const labelBounds = flowRouteLabelBounds(route, relation);

        return { route, ...(labelBounds === undefined ? {} : { labelBounds }) };
      }

      if (relation.routing.kind === 'orthogonal') {
        const choices = createFlowOrthogonalCandidates(
          input,
          elements,
          relationIndex,
          endpoints[relationIndex],
          context,
        );
        orthogonalCandidates.set(relationIndex, choices);
        const route = choices[0],
          labelBounds = flowRouteLabelBounds(route, relation);
        return { route, ...(labelBounds === undefined ? {} : { labelBounds }) };
      }
      const source = resolveFlowEndpointPosition(endpoints[relationIndex].source, elements, context, {
        relationIndex,
        end: 'source',
      });
      const target = resolveFlowEndpointPosition(endpoints[relationIndex].target, elements, context, {
        relationIndex,
        end: 'target',
      });
      if (relation.routing.kind === 'curve' || relation.routing.kind === 'cubic') {
        const route = createFlowBezierBaseline(relation.routing, [source, target], relation, relationIndex);
        const labelBounds = flowRouteLabelBounds(route, relation);
        return { route, ...(labelBounds === undefined ? {} : { labelBounds }) };
      }

      if (relation.routing.kind === 'bend') {
        const route: FlowLayoutRoute =
          'outAngle' in relation.routing
            ? { ...relation.routing, points: [source, target] }
            : {
                ...relation.routing,
                bendAngle: relation.routing.bendAngle ?? FLOW_BEND_ANGLES[0],
                bendDirection: relation.routing.bendDirection ?? 'left',
                points: [source, target],
              };

        try {
          createFlowBendCurve(route);
          const labelBounds = flowRouteLabelBounds(route, relation);
          return { route, ...(labelBounds === undefined ? {} : { labelBounds }) };
        } catch (cause) {
          return flowBendGeometryFailure(relationIndex, relation, cause);
        }
      }

      const points =
        relation.routing.kind === 'straight'
          ? [source, target]
          : relation.routing.kind === FlowRoutingKind.HorizontalThenVertical
            ? collapsePoints([source, [target[0], source[1]], target])
            : collapsePoints([source, [source[0], target[1]], target]);
      const route: FlowLayoutRoute = { ...relation.routing, points };
      const labelBounds =
        relation.labelPlacement === undefined
          ? relation.labelSize === undefined
            ? undefined
            : compactRouteLabelBounds(points, relation.labelSize)
          : flowRouteLabelBounds(route, relation);

      return { route, ...(labelBounds === undefined ? {} : { labelBounds }) };
    },
  );

  const isAutomatic = (relation: InputFlowLayoutRelation): boolean => isFlowAutomaticRouting(relation.routing);

  for (const [relationIndex, relation] of input.relations.entries()) {
    const routing = relation.routing;
    if (routing.kind === 'orthogonal') {
      const candidates = orthogonalCandidates.get(relationIndex)!;
      const first = candidates[0];
      if (first.points.length === 2) continue;

      const obstacles = flowRelationObstacles(input, elements, relation);
      const labels = flowPriorLabelReservations(input.relations, routed, relationIndex);
      let best = { route: first, ...evaluateFlowOrthogonalConflicts(first, relation, obstacles, labels) };

      for (const route of candidates.slice(1)) {
        const candidate = { route, ...evaluateFlowOrthogonalConflicts(route, relation, obstacles, labels) };
        const difference = candidate.score.findIndex(
          (value, scoreIndex) => Math.abs(value - best.score[scoreIndex]) > DEFAULT_EPSILON,
        );
        if (difference >= 0 && candidate.score[difference] < best.score[difference]) best = candidate;
      }

      routed[relationIndex] = {
        route: best.route,
        ...(best.labelBounds === undefined ? {} : { labelBounds: best.labelBounds }),
      };
      continue;
    }

    const initialBezier = routed[relationIndex].route;
    if (isAutomatic(relation) && (initialBezier.kind === 'curve' || initialBezier.kind === 'cubic')) {
      const scope = commonScope(index.scopes.get(relation.source.id) ?? [], index.scopes.get(relation.target.id) ?? []);
      const scopeLayout = scope === undefined ? input.layout : (index.layouts.get(scope) ?? input.layout);
      routed[relationIndex] = selectFlowBezierRoute(
        initialBezier,
        relation,
        scopeLayout,
        flowRelationObstacles(input, elements, relation),
        flowPriorLabelReservations(input.relations, routed, relationIndex),
      );
      continue;
    }

    if (!isAutomatic(relation) || routing.kind !== 'bend' || 'outAngle' in routing) continue;

    const initial = routed[relationIndex].route;
    if (initial.kind !== 'bend' || !('bendAngle' in initial)) continue;

    const obstacles = flowRelationObstacles(input, elements, relation);
    const otherOutputs = routed.filter(
      (other, otherIndex) =>
        other.labelBounds !== undefined &&
        otherIndex !== relationIndex &&
        (otherIndex < relationIndex || !isAutomatic(input.relations[otherIndex])),
    );
    const angles = routing.bendAngle === undefined ? FLOW_BEND_ANGLES : [routing.bendAngle];
    const directions: ReadonlyArray<'left' | 'right'> =
      routing.bendDirection === undefined ? ['left', 'right'] : [routing.bendDirection];

    try {
      let bestNodes: readonly [number, number] | undefined;
      let finalists: Array<FlowBendRoute> = [];

      for (const bendAngle of angles)
        for (const bendDirection of directions) {
          const route = { ...initial, bendAngle, bendDirection };
          const nodes = scoreFlowBendNodes(route, relation, obstacles);
          const difference =
            bestNodes === undefined
              ? -1
              : nodes.findIndex((value, scoreIndex) => Math.abs(value - bestNodes![scoreIndex]) > DEFAULT_EPSILON);
          if (bestNodes === undefined || (difference >= 0 && nodes[difference] < bestNodes[difference])) {
            bestNodes = nodes;
            finalists = [route];
          } else if (difference < 0) finalists.push(route);
        }

      let bestLabels = Infinity;

      for (const route of finalists) {
        const labelBounds = flowRouteLabelBounds(route, relation);
        let conflicts = 0;

        // 节点评分已决胜时无需计算标签冲突；其预留盒仍作为输出交付
        if (finalists.length > 1) {
          const segment = createFlowBendCurve(route);

          for (const other of otherOutputs) {
            if (findFlowCurveObstacleIntervals(segment, other.labelBounds!).length > 0) conflicts += 1;
            if (labelBounds !== undefined && doFlowBoundsOverlap(labelBounds, other.labelBounds!)) conflicts += 1;
          }

          if (labelBounds !== undefined)
            for (const obstacle of obstacles) if (doFlowBoundsOverlap(labelBounds, obstacle.bounds)) conflicts += 1;
        }

        if (conflicts < bestLabels) {
          bestLabels = conflicts;
          routed[relationIndex] = { route, ...(labelBounds === undefined ? {} : { labelBounds }) };
        }

        // 候选已按小角度、左侧优先排序，零标签冲突不可能再改善
        if (conflicts === 0) break;
      }
    } catch (cause) {
      flowBendGeometryFailure(relationIndex, relation, cause);
    }
  }

  return routed.map((output, relationIndex) => ({ ...output, ...endpoints[relationIndex] }));
};
