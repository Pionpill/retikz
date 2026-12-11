import { resolvePathLabelPlacement } from '@retikz/core';
import type { IRChild } from '@retikz/core';
import type { IRGraph, IRGraphRelation } from '@retikz/graph';
import { GraphType, createGroupBodyAllocation } from '@retikz/graph';
import type { BoundsRect, Position } from '@retikz/math';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import type { FlowLayoutElementOutput, FlowLayoutOutput, FlowLayoutRelationOutput } from '../../contract';
import type { CanonicalFlowElement, CanonicalFlowEntity, CanonicalFlowRelation } from '../../resolve';
import type { FlowLeafMeasurement, FlowElementMeasurement, FlowMeasurement } from './types';

const materializationFailure = (
  label: string,
  path: ReadonlyArray<string | number>,
  reason: string,
  relatedIds: ReadonlyArray<string> = [label],
): never => {
  throw new RetikzDiagramError({
    code: RetikzDiagramErrorCode.FlowMaterializationFailed,
    message: `Flow geometry for '${label}' could not be materialized through Graph: ${reason}`,
    details: { stage: 'materialize', path, relatedIds, reason },
  });
};

const boundsOf = (
  id: string,
  path: ReadonlyArray<string | number>,
  boundsById: ReadonlyMap<string, Readonly<BoundsRect>>,
): Readonly<BoundsRect> =>
  boundsById.get(id) ?? materializationFailure(id, path, 'layout output omitted element bounds.');

const measurementOf = (
  element: CanonicalFlowElement,
  measurements: ReadonlyMap<string, FlowElementMeasurement>,
): FlowElementMeasurement =>
  measurements.get(element.id) ?? materializationFailure(element.id, element.path, 'measurement record is missing.');

const translatedElement = (
  element: CanonicalFlowEntity,
  parentOrigin: Position,
  bounds: Readonly<BoundsRect>,
  measurement: FlowLeafMeasurement,
): IRChild => {
  const localX = bounds.x - parentOrigin[0] - measurement.probe.allocationBounds.x;
  const localY = bounds.y - parentOrigin[1] - measurement.probe.allocationBounds.y;
  return { ...measurement.graph, position: [localX, localY] };
};

const materializeElements = (
  elements: ReadonlyArray<CanonicalFlowElement>,
  parentOrigin: Position,
  boundsById: ReadonlyMap<string, Readonly<BoundsRect>>,
  measurements: ReadonlyMap<string, FlowElementMeasurement>,
): Array<IRChild> =>
  elements.map(element => {
    const bounds = boundsOf(element.id, element.path, boundsById);
    const measurement = measurementOf(element, measurements);
    if (element.type === 'entity') {
      if ('probe' in measurement) return translatedElement(element, parentOrigin, bounds, measurement);
      return materializationFailure(element.id, element.path, 'leaf received Flow scope measurement.');
    }

    if ('probe' in measurement) {
      return materializationFailure(element.id, element.path, 'Flow scope received leaf measurement.');
    }

    const contentWidth = bounds.width - measurement.contentInsets.left - measurement.contentInsets.right;
    const contentHeight = bounds.height - measurement.contentInsets.top - measurement.contentInsets.bottom;
    const contentOrigin: Position = [
      bounds.x + measurement.contentInsets.left,
      bounds.y + measurement.contentInsets.top,
    ];
    const transforms = [
      {
        kind: 'translate' as const,
        x: bounds.x - parentOrigin[0],
        y: bounds.y - parentOrigin[1],
      },
    ];
    if (element.type === 'layout') {
      return {
        type: 'scope',
        transforms,
        children: materializeElements(element.elements, contentOrigin, boundsById, measurements),
      };
    }

    return {
      ...element.graph,
      transforms,
      children: [
        createGroupBodyAllocation({ x: 0, y: 0, width: contentWidth, height: contentHeight }),
        ...materializeElements(element.elements, contentOrigin, boundsById, measurements),
      ],
    };
  });

const materializeRelation = (relation: CanonicalFlowRelation, output: FlowLayoutRelationOutput): IRGraphRelation => {
  const { route: routing, source, target } = output;
  const innerPoints = routing.points.slice(1, -1);
  const labelSource = relation.source.label;
  const label =
    labelSource === undefined
      ? undefined
      : typeof labelSource === 'object' && !Array.isArray(labelSource)
        ? { ...labelSource, side: resolvePathLabelPlacement(labelSource, true).side }
        : { text: labelSource };
  const bend =
    routing.kind === 'bend'
      ? 'outAngle' in routing
        ? { outAngle: routing.outAngle, inAngle: routing.inAngle, looseness: routing.looseness }
        : { bendDirection: routing.bendDirection, bendAngle: routing.bendAngle }
      : undefined;

  return {
    ...relation.graph,
    source,
    target,
    route: [
      { type: 'step', kind: 'move', to: source },
      ...(routing.kind === 'smooth'
        ? [
            {
              type: 'step' as const,
              kind: 'smooth' as const,
              points: [...innerPoints.map(point => [point[0], point[1]] as Position), target],
              tension: routing.tension,
            },
          ]
        : routing.kind === 'curve'
          ? [
              {
                type: 'step' as const,
                kind: 'curve' as const,
                to: target,
                control: [...routing.control] as [number, number],
              },
            ]
          : routing.kind === 'cubic'
            ? [
                {
                  type: 'step' as const,
                  kind: 'cubic' as const,
                  to: target,
                  control1: [...routing.control1] as [number, number],
                  control2: [...routing.control2] as [number, number],
                },
              ]
            : bend !== undefined
              ? [{ type: 'step' as const, kind: 'bend' as const, to: target, ...bend }]
              : [
                  ...innerPoints.map(point => ({
                    type: 'step' as const,
                    kind: 'line' as const,
                    to: [point[0], point[1]] as [number, number],
                  })),
                  { type: 'step' as const, kind: 'line' as const, to: target },
                ]),
    ],
    ...('cornerRadius' in routing && routing.cornerRadius > 0 ? { cornerRadius: routing.cornerRadius } : {}),
    ...(label === undefined ? {} : { labels: [label] }),
  };
};

/**
 * 将布局确定的元素边界物化为仅包含元素与分组嵌套树的 `IRGraph`，供端点查询与最终渲染共用
 *
 * @param measurement 布局前采集的完整测量快照
 * @param elements 全部元素在 Flow 根坐标系中的布局矩形
 * @returns 携带真实元素形状、分组外框与嵌套包含关系的 `IRGraph`
 * @throws {RetikzDiagramError} 缺少某元素的布局矩形或测量记录类型不匹配时抛出 `DIAGRAM_FLOW_MATERIALIZATION_FAILED`
 */
export const materializeFlowElements = (
  measurement: FlowMeasurement,
  elements: ReadonlyArray<FlowLayoutElementOutput>,
): IRGraph => ({
  namespace: 'graph',
  type: GraphType.Graph,
  children: materializeElements(
    measurement.diagram.elements,
    [0, 0],
    new Map(elements.map(element => [element.id, element.bounds])),
    measurement.elementMeasurements,
  ),
});

/**
 * 将已校验的完整 Flow 布局输出（含元素、分组与关系路由）物化为可供 Graph 编译绘制的 `IRGraph`
 *
 * @param measurement 布局前采集的完整测量快照
 * @param output 已校验的完整 Flow 布局输出
 * @returns 包含全部定位元素与路由关系的 `IRGraph`
 * @throws {RetikzDiagramError} 缺少某元素的布局矩形或测量记录不匹配时抛出 `DIAGRAM_FLOW_MATERIALIZATION_FAILED`
 */
export const materializeFlowGraph = (measurement: FlowMeasurement, output: FlowLayoutOutput): IRGraph => {
  const relations = measurement.diagram.relations.map((relation, relationIndex) => {
    const relationOutput = output.relations[relationIndex];
    return materializeRelation(relation, relationOutput);
  });
  return {
    namespace: 'graph',
    type: GraphType.Graph,
    children: [...materializeFlowElements(measurement, output.elements).children!, ...relations],
  };
};
