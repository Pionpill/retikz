import type { BoundsRect, Position } from '@retikz/math';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import type { FlowLayoutOutput } from '../../contract';
import type { CanonicalFlowElement, CanonicalFlowRelation } from '../../resolve';
import type {
  FlowRelationArtifact,
  FlowRouteArtifact,
  FlowArtifactBounds,
  FlowDiagramArtifact,
  FlowElementArtifact,
} from '../../schemas';

const translateBounds = (bounds: Readonly<BoundsRect>, offset: Readonly<Position>): Readonly<BoundsRect> => ({
  x: bounds.x + offset[0],
  y: bounds.y + offset[1],
  width: bounds.width,
  height: bounds.height,
});

const translateArtifactBounds = (
  allocationBounds: Readonly<BoundsRect>,
  visualBounds: Readonly<BoundsRect>,
  offset: Readonly<Position>,
): FlowArtifactBounds => ({
  allocationBounds: translateBounds(allocationBounds, offset),
  visualBounds: translateBounds(visualBounds, offset),
});

const artifactElements = (
  elements: ReadonlyArray<CanonicalFlowElement>,
  boundsById: ReadonlyMap<string, Readonly<BoundsRect>>,
  drawingOffset: Readonly<Position>,
): Array<FlowElementArtifact> =>
  elements.map(element => {
    const bounds = boundsById.get(element.id);
    if (bounds === undefined) {
      throw new RetikzDiagramError({
        code: RetikzDiagramErrorCode.FlowMaterializationFailed,
        message: `Flow artifact geometry is missing for '${element.id}'.`,
        details: {
          stage: 'materialize',
          path: element.path,
          relatedIds: [element.id],
          reason: 'artifact element geometry is missing',
        },
      });
    }

    if (element.type !== 'entity') {
      return {
        id: element.id,
        kind: element.type,
        bounds: translateBounds(bounds, drawingOffset),
        elements: artifactElements(element.elements, boundsById, drawingOffset),
      };
    }

    return { id: element.id, kind: element.type, bounds: translateBounds(bounds, drawingOffset) };
  });

const artifactRelations = (
  relations: ReadonlyArray<CanonicalFlowRelation>,
  output: FlowLayoutOutput,
  drawingOffset: Readonly<Position>,
): Array<FlowRelationArtifact> =>
  relations.map((relation, index) => {
    const geometry = output.relations[index];
    const routing = geometry.route;
    const translatePoint = (point: Readonly<Position>): Position => [
      point[0] + drawingOffset[0],
      point[1] + drawingOffset[1],
    ];
    const route: FlowRouteArtifact =
      routing.kind === 'curve'
        ? {
            ...routing,
            points: [translatePoint(routing.points[0]), translatePoint(routing.points[1])],
            control: translatePoint(routing.control),
          }
        : routing.kind === 'cubic'
          ? {
              ...routing,
              points: [translatePoint(routing.points[0]), translatePoint(routing.points[1])],
              control1: translatePoint(routing.control1),
              control2: translatePoint(routing.control2),
            }
          : routing.kind === 'bend'
            ? {
                ...routing,
                points: [translatePoint(routing.points[0]), translatePoint(routing.points[1])] as [Position, Position],
              }
            : { ...routing, points: routing.points.map(translatePoint) };

    return {
      source: geometry.source,
      target: geometry.target,
      route,
      ...(geometry.labelBounds === undefined
        ? {}
        : { labelReservation: translateBounds(geometry.labelBounds, drawingOffset) }),
    };
  });

/**
 * 将外框装配几何与平移后的元素、关系布局结果组装为渲染器无关的 `FlowDiagramArtifact`
 *
 * @param options 布局名称、外框及具名区域几何、绘图区偏移、规范元素/关系及布局输出
 * @returns 位于统一外框局部坐标系中的 `FlowDiagramArtifact`
 * @throws {RetikzDiagramError} 缺少某元素的布局矩形时抛出 `DIAGRAM_FLOW_MATERIALIZATION_FAILED`
 */
export const createFlowDiagramArtifact = (options: {
  /** 生成本次几何结果的 Flow 布局定义名称 */
  definitionName: string;
  /** 完整图示外框的分配矩形 */
  frameAllocationBounds: Readonly<BoundsRect>;
  /** 完整图示外框的可见矩形 */
  frameVisualBounds: Readonly<BoundsRect>;
  /** 外框内各具名区域的几何映射 */
  regions: FlowDiagramArtifact['regions'];
  /** 主绘图区原点相对外框局部坐标系的平移量 */
  drawingOffset: Readonly<Position>;
  /** 规范元素树 */
  elements: ReadonlyArray<CanonicalFlowElement>;
  /** 规范关系列表 */
  relations: ReadonlyArray<CanonicalFlowRelation>;
  /** 已校验的布局求解输出 */
  output: FlowLayoutOutput;
}): FlowDiagramArtifact => {
  const boundsById = new Map(options.output.elements.map(element => [element.id, element.bounds]));
  return {
    layout: { definition: options.definitionName },
    frame: translateArtifactBounds(options.frameAllocationBounds, options.frameVisualBounds, [0, 0]),
    regions: options.regions,
    elements: artifactElements(options.elements, boundsById, options.drawingOffset),
    relations: artifactRelations(options.relations, options.output, options.drawingOffset),
  };
};
