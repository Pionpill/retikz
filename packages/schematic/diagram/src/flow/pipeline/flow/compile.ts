import type { CompositeCompileContext, CompositeCompileResult, IRScope, LayoutChildResult } from '@retikz/core';
import { RetikzCoreError } from '@retikz/core';
import { intrinsicLayoutProposal, requiredLayoutProbe } from '@retikz/layout';
import type { Position } from '@retikz/math';

import { composeDiagramFoundation, resolveDiagramFoundation } from '../../../_diagram';
import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import type { FlowLayoutElementOutput } from '../../contract';
import type { FlowLayoutDefinition } from '../../contract';
import type { FlowDiagramDefinitionRegistries } from '../../providers';
import type { CanonicalFlowElement, CanonicalFlowDiagram } from '../../resolve';
import { assertFlowLayoutCapabilities, resolveFlowDiagram } from '../../resolve';
import type { FlowDiagramArtifact, IRFlowDiagram } from '../../schemas';
import { createFlowDiagramArtifact } from './artifact';
import { executeFlowLayout } from './execute-layout';
import { createFlowLayoutExecutionContext } from './layout-placement';
import { materializeFlowElements, materializeFlowGraph } from './materialize';
import { measureFlowDiagram } from './measure';
import { warnFlowRouteConflicts } from './route-warnings';
import type { FlowMeasurement } from './types';

const flowScopeProps = (source: IRFlowDiagram): Omit<IRScope, 'type' | 'children'> => {
  const {
    namespace: _namespace,
    type: _type,
    presentation: _presentation,
    frame: _frame,
    defaultDiagram: _defaultDiagram,
    defaultFlow: _defaultFlow,
    graphRules: _graphRules,
    layout: _layout,
    routing: _routing,
    entities: _entities,
    groups: _groups,
    layouts: _layouts,
    children: _children,
    relations: _relations,
    ...scope
  } = source;
  void _namespace;
  void _type;
  void _presentation;
  void _frame;
  void _defaultDiagram;
  void _defaultFlow;
  void _graphRules;
  void _layout;
  void _routing;
  void _entities;
  void _groups;
  void _layouts;
  void _children;
  void _relations;

  return scope;
};

const materializationFailure = (
  definition: string,
  stage: 'materialize' | 'assemble',
  reason: string,
  cause: unknown,
  context: Readonly<{ path: ReadonlyArray<string | number>; relatedIds?: ReadonlyArray<string> }>,
): never => {
  throw new RetikzDiagramError({
    code: RetikzDiagramErrorCode.FlowMaterializationFailed,
    message: `Flow Diagram could not complete the ${stage} stage: ${reason}`,
    details: {
      stage,
      path: context.path,
      ...(context.relatedIds === undefined ? {} : { relatedIds: context.relatedIds }),
      definition,
      reason,
    },
    cause,
  });
};

/** 为 Graph 绘图区探测失败提取最具体的输入路径与关联元素列表 */
const drawingFailureContext = (
  diagram: CanonicalFlowDiagram,
): Readonly<{ path: ReadonlyArray<string | number>; relatedIds: ReadonlyArray<string> }> => {
  if (diagram.relations.length > 0) {
    return {
      path: diagram.relations.length === 1 ? diagram.relations[0].path : [],
      relatedIds: [
        ...new Set(diagram.relations.flatMap(relation => [relation.source.source.id, relation.source.target.id])),
      ],
    };
  }

  const elements = (values: ReadonlyArray<CanonicalFlowElement>): ReadonlyArray<CanonicalFlowElement> =>
    values.flatMap(element => [element, ...(element.type === 'entity' ? [] : elements(element.elements))]);
  const authoredElements = elements(diagram.elements);

  return {
    path: authoredElements.length === 1 ? authoredElements[0].path : [],
    relatedIds: authoredElements.map(element => element.id),
  };
};

/** 在当前测量快照上执行布局回调，并提供带按快照缓存的端点与穿点查询能力 */
const layoutMeasuredFlow = (
  source: IRFlowDiagram,
  measurement: FlowMeasurement,
  definition: FlowLayoutDefinition,
  context: CompositeCompileContext,
) => {
  let queryElementsKey: string | undefined;
  let queryLayout: LayoutChildResult | undefined;
  const layoutQueryElements = (elements: ReadonlyArray<FlowLayoutElementOutput>): LayoutChildResult => {
    const elementsKey = JSON.stringify(elements);
    if (queryLayout === undefined || queryElementsKey !== elementsKey) {
      const queryScope: IRScope = {
        type: 'scope',
        localNamespace: true,
        ...(source.transforms === undefined ? {} : { transforms: source.transforms }),
        children: [materializeFlowElements(measurement, elements)],
      };
      queryLayout = requiredLayoutProbe(context, queryScope, intrinsicLayoutProposal('natural'));
      queryElementsKey = elementsKey;
    }
    return queryLayout;
  };
  return executeFlowLayout(definition, measurement.input, {
    ...createFlowLayoutExecutionContext(context, measurement.input),
    resolveEndpoint: query => {
      try {
        return context.resolvePathTargets(layoutQueryElements(query.elements), {
          source: query.target,
          points: [],
        }).source;
      } catch (cause) {
        return materializationFailure(definition.name, 'materialize', 'Endpoint boundary query failed.', cause, {
          path: query.origin === undefined ? [] : ['relations', query.origin.relationIndex, query.origin.end],
          relatedIds: [query.target.id],
        });
      }
    },
    resolveRoutePoints: query => {
      try {
        const resolved = context.resolvePathTargets(layoutQueryElements(query.elements), {
          source: query.source,
          points: [...query.points, query.target],
        });
        return [resolved.source, ...resolved.points];
      } catch (cause) {
        const index = measurement.input.relations.findIndex(
          relation =>
            relation.source.id === query.source.id &&
            relation.target.id === query.target.id &&
            relation.routing.kind === 'smooth' &&
            JSON.stringify(relation.routing.points) === JSON.stringify(query.points),
        );
        const queryPath = cause instanceof RetikzCoreError ? cause.details?.path : undefined;
        const pointMatch = typeof queryPath === 'string' ? /^points\[(\d+)\]$/.exec(queryPath) : null;
        const pointIndex = pointMatch === null ? undefined : Number(pointMatch[1]);

        return materializationFailure(definition.name, 'materialize', 'Smooth waypoint query failed.', cause, {
          path:
            index < 0
              ? []
              : queryPath === 'source'
                ? ['relations', index, 'source']
                : pointIndex === query.points.length
                  ? ['relations', index, 'target']
                  : ['relations', index, 'routing', 'points', ...(pointIndex === undefined ? [] : [pointIndex])],
          relatedIds: [query.source.id, query.target.id],
        });
      }
    },
  });
};

/**
 * 创建 Flow 流程图的编译回调，串联解析、能力检查、测量、布局求解、诊断、Graph 物化、外框装配与产物生成
 *
 * @param options 已校验的 Flow、Diagram 与 Graph 扩展注册表集合
 * @returns 供 `defineComposite` 使用的编译回调
 */
export const createCompileFlowDiagram =
  (options: FlowDiagramDefinitionRegistries) =>
  (source: IRFlowDiagram, context: CompositeCompileContext): CompositeCompileResult<FlowDiagramArtifact> => {
    context = context.withScope(source);
    const definition = options.flowLayouts.defaultLayout;
    const diagram = resolveFlowDiagram(source, {
      theme: context.theme,
      flowThemeDefinitions: options.flowThemeDefinitions,
      graph: options.graph,
    });
    assertFlowLayoutCapabilities(definition, diagram);

    const measurement = measureFlowDiagram(diagram, context, definition, options.graph);
    // measurement 与 source 在回调内固定，完整 elements 快照决定查询投影是否仍然有效
    const output = layoutMeasuredFlow(source, measurement, definition, context);
    warnFlowRouteConflicts(measurement, output, context);

    const drawing = materializeFlowGraph(measurement, output);

    try {
      requiredLayoutProbe(context, drawing, intrinsicLayoutProposal('natural'));
    } catch (cause) {
      return materializationFailure(
        definition.name,
        'materialize',
        'Render-ready Graph probe failed.',
        cause,
        drawingFailureContext(diagram),
      );
    }

    const foundationResolution = resolveDiagramFoundation(
      {
        ...(source.presentation === undefined ? {} : { presentation: source.presentation }),
        ...(source.frame === undefined ? {} : { frame: source.frame }),
        ...(source.defaultDiagram === undefined ? {} : { defaultDiagram: source.defaultDiagram }),
      },
      { theme: context.theme, diagramThemeDefinitions: options.diagramThemeDefinitions },
    );
    let foundation;

    try {
      foundation = composeDiagramFoundation(foundationResolution, drawing, context);
    } catch (cause) {
      return materializationFailure(definition.name, 'assemble', 'Diagram Foundation probe failed.', cause, {
        path: [],
      });
    }

    const drawingOffset: Position = [foundation.drawingOffset[0], foundation.drawingOffset[1]];
    const artifact = createFlowDiagramArtifact({
      definitionName: definition.name,
      frameAllocationBounds: foundation.frame.allocationBounds,
      frameVisualBounds: foundation.frame.visualBounds,
      regions: { ...foundation.regions, drawing: { ...foundation.regions.drawing, origin: drawingOffset } },
      drawingOffset,
      elements: diagram.elements,
      relations: diagram.relations,
      output,
    });
    return {
      allocationBounds: foundation.frame.allocationBounds,
      children: [context.createScope(flowScopeProps(source), [context.replay(foundation.frame)])],
      artifact,
    };
  };
