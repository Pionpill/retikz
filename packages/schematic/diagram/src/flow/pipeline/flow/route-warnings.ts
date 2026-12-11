import type { CompositeCompileContext } from '@retikz/core';

import type { FlowLayoutOutput } from '../../contract';
import {
  evaluateFlowBezierConflicts,
  evaluateFlowOrthogonalConflicts,
  flowBendGeometryFailure,
  flowPriorLabelReservations,
  flowRelationObstacles,
  flowSmoothConflicts,
  isFlowAutomaticRouting,
  scoreFlowBendNodes,
} from '../../providers';
import type { FlowMeasurement } from './types';

/**
 * 检查最终布局输出中各关系参考路由与障碍元素及先序标签的潜在冲突，并通过 `context.warn` 发布非致命诊断警告
 *
 * @param measurement 布局前采集的完整测量快照
 * @param output 已校验的最终布局输出
 * @param context 当前复合组件编译上下文
 */
export const warnFlowRouteConflicts = (
  measurement: FlowMeasurement,
  output: FlowLayoutOutput,
  context: CompositeCompileContext,
) => {
  for (const [index, geometry] of output.relations.entries()) {
    if (geometry.route.kind === 'smooth') {
      const relation = measurement.input.relations[index];
      const conflicts = flowSmoothConflicts(
        geometry.route,
        relation,
        flowRelationObstacles(measurement.input, output.elements, relation),
      );
      if (conflicts.length > 0)
        context.warn(
          'FlowSmoothObstacleConflict',
          `Smooth reference curve conflicts with ${conflicts.join(', ')}; keep authored waypoints and inspect the final drawing.`,
          ['relations', index, 'routing', 'points'],
        );
      continue;
    }

    if (geometry.route.kind === 'curve' || geometry.route.kind === 'cubic') {
      const relation = measurement.input.relations[index];
      const conflicts = evaluateFlowBezierConflicts(
        geometry.route,
        relation,
        flowRelationObstacles(measurement.input, output.elements, relation),
        flowPriorLabelReservations(measurement.input.relations, output.relations, index),
      );
      if (conflicts.nodes > 0 || conflicts.labelConflicts > 0)
        context.warn(
          isFlowAutomaticRouting(relation.routing) ? 'FlowBezierSearchExhausted' : 'FlowBezierObstacleConflict',
          `Bezier reference geometry conflicts with ${conflicts.relatedIds.join(', ')}; inspect the final drawing.`,
          ['relations', index],
        );
      continue;
    }

    if (geometry.route.kind === 'orthogonal') {
      if (geometry.route.points.length === 2) continue;

      const relation = measurement.input.relations[index];
      const { score } = evaluateFlowOrthogonalConflicts(
        geometry.route,
        relation,
        flowRelationObstacles(measurement.input, output.elements, relation),
        flowPriorLabelReservations(measurement.input.relations, output.relations, index),
      );
      if (score[0] > 0 || score[2] > 0)
        context.warn(
          'FlowOrthogonalObstacleConflict',
          'Orthogonal reference route conflicts with nodes or labels; the best available route is retained.',
          ['relations', index],
        );
      continue;
    }

    if (geometry.route.kind !== 'bend') continue;

    const relation = measurement.input.relations[index];
    let conflictCount: number;

    try {
      [conflictCount] = scoreFlowBendNodes(
        geometry.route,
        relation,
        flowRelationObstacles(measurement.input, output.elements, relation),
      );
    } catch (cause) {
      return flowBendGeometryFailure(index, relation, cause);
    }

    if (conflictCount > 0)
      context.warn(
        'FlowBendObstacleConflict',
        'Bend reference curve may intersect node bounds; inspect the drawing and adjust routing if needed.',
        measurement.diagram.relations[index].path,
      );
  }
};
