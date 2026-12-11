import type { IRNode, CompositeCompileContext } from '@retikz/core';
import { resolveBoxSpacing } from '@retikz/core';
import type { GraphDefinitionRegistries, IRGraphEntity, GraphDefinitionOptions } from '@retikz/graph';
import {
  measureResolvedGroupShell,
  resolveGraphDefinitionOptions,
  resolveRelation,
  resolveRelationAppearance,
} from '@retikz/graph';
import { intrinsicLayoutProposal, requiredLayoutProbe } from '@retikz/layout';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import type { CanonicalFlowLayoutOptions } from '../../contract';
import type {
  FlowLayoutDefinition,
  InputFlowLayoutLeaf,
  InputFlowLayoutElement,
  InputFlowLayoutRelation,
} from '../../contract';
import type {
  CanonicalFlowDiagram,
  CanonicalFlowElement,
  CanonicalFlowEntity,
  CanonicalFlowRelation,
} from '../../resolve';
import { mergeFlowLayoutIntent, resolveEffectiveFlowLayout, resolveEffectiveFlowPlacement } from '../../resolve';
import type { IRFlowLayout } from '../../schemas';
import type { IRFlowLayoutIntent } from '../../schemas';
import { allocateFlowGroupHeights } from './container-height';
import { allocateFlowContainerWidths } from './container-width';
import type { FlowElementMeasurement, FlowMeasurement } from './types';

type MeasurementState = {
  entityContexts: Map<string, CompositeCompileContext>;
  elementMeasurements: Map<string, FlowElementMeasurement>;
  effectiveLayouts: Map<string, CanonicalFlowLayoutOptions>;
  scopePaths: Map<string, ReadonlyArray<string>>;
};

/** 探测单个实体的自然尺寸与外边距，并将最终采用的 Graph IR 与探测结果写入测量状态 */
const measureEntity = (
  element: CanonicalFlowEntity,
  graph: IRGraphEntity,
  context: CompositeCompileContext,
  state: MeasurementState,
): InputFlowLayoutLeaf => {
  const child = { ...graph, position: [0, 0] as const };
  const probe = requiredLayoutProbe(context, child, intrinsicLayoutProposal('natural'));
  const margin = resolveBoxSpacing(graph.layout?.margin, 0);
  state.elementMeasurements.set(element.id, { graph, probe });
  state.entityContexts.set(element.id, context);

  return {
    kind: 'leaf',
    id: element.id,
    ...(element.rank === undefined ? {} : { rank: element.rank }),
    size: { width: probe.allocationBounds.width, height: probe.allocationBounds.height },
    margin,
  };
};

/** 对设置了 `itemWidth: 'match-largest'` 的固定排列容器，按最大自然可见宽度统一重测其直接实体子项 */
const applyLayoutItemWidth = (
  source: IRFlowLayout,
  elements: ReadonlyArray<CanonicalFlowElement>,
  measuredElements: ReadonlyArray<InputFlowLayoutElement>,
  context: CompositeCompileContext,
  state: MeasurementState,
): ReadonlyArray<InputFlowLayoutElement> => {
  const itemWidth = source.itemWidth;
  if (itemWidth !== 'match-largest') return measuredElements;

  const leafMeasurements = elements.flatMap(element => {
    if (element.type !== 'entity') return [];
    const measurement = state.elementMeasurements.get(element.id);
    return measurement !== undefined && 'probe' in measurement ? [{ element, measurement }] : [];
  });
  const targetWidth = Math.max(...leafMeasurements.map(({ measurement }) => measurement.probe.visualBounds.width), 0);
  if (leafMeasurements.length === 0) return measuredElements;

  return measuredElements.map((measured, index) => {
    const element = elements[index];
    if (element.type !== 'entity') return measured;

    const graph = {
      ...element.graph,
      layout: { ...element.graph.layout, width: targetWidth },
    };

    return measureEntity(element, graph, context, state);
  });
};

const measureFailure = (element: CanonicalFlowElement | CanonicalFlowRelation, cause: unknown): never => {
  const isElement = 'type' in element;
  const relatedIds = isElement ? [element.id] : [element.source.source.id, element.source.target.id];
  const label = isElement ? `${element.type} '${element.id}'` : `relation at ${element.path.join('.')}`;
  throw new RetikzDiagramError({
    code: RetikzDiagramErrorCode.FlowMeasurementFailed,
    message: `Flow ${label} could not be measured by its Graph pipeline.`,
    details: {
      stage: 'measure',
      path: element.path,
      relatedIds,
      providerKey: `graph.${isElement ? element.type : 'relation'}`,
    },
    cause,
  });
};

const measureRelationLabel = (
  relation: CanonicalFlowRelation,
  context: CompositeCompileContext,
  graphOptions: GraphDefinitionRegistries,
): Readonly<{ width: number; height: number }> | undefined => {
  if (relation.source.label === undefined) return undefined;

  try {
    const resolvedGraphOptions = graphOptions;
    const canonicalRelation = resolveRelation(relation.graph, resolvedGraphOptions);
    const appearance = resolveRelationAppearance(canonicalRelation, {
      ...resolvedGraphOptions,
      theme: context.theme,
    });
    const label = relation.source.label;
    const fullLabel = typeof label === 'object' && !Array.isArray(label) ? label : undefined;
    const textColor = fullLabel?.textColor ?? appearance.labelTextForeground;
    const labelNode: IRNode = {
      type: 'node',
      position: [0, 0],
      shape: 'rectangle',
      scale: 1,
      rotate: 0,
      text: typeof label === 'object' && !Array.isArray(label) ? label.text : label,
      style: {
        fill: 'none',
        stroke: 'none',
        strokeWidth: 0,
        ...(textColor === undefined ? {} : { textColor }),
        font: { ...appearance.labelFont, ...fullLabel?.font },
        opacity: fullLabel?.opacity ?? appearance.labelOpacity,
      },
      layout: {
        padding: 0,
        margin: 0,
        minimumSize: 0,
        maxTextWidth: fullLabel?.maxTextWidth,
        lineHeight: fullLabel?.lineHeight,
      },
    };

    return requiredLayoutProbe(context, labelNode, intrinsicLayoutProposal('natural')).slotSize;
  } catch (cause) {
    return measureFailure(relation, cause);
  }
};

const measureElements = (
  elements: ReadonlyArray<CanonicalFlowElement>,
  context: CompositeCompileContext,
  definition: FlowLayoutDefinition,
  graphOptions: GraphDefinitionRegistries,
  inheritedLayout: CanonicalFlowLayoutOptions,
  inheritedLayoutIntent: IRFlowLayoutIntent,
  ancestorScopeIds: ReadonlyArray<string>,
  state: MeasurementState,
  fixedWidth?: number,
): ReadonlyArray<InputFlowLayoutElement> =>
  elements.map(element => {
    state.scopePaths.set(element.id, ancestorScopeIds);
    if (element.type !== 'entity') {
      try {
        const layoutIntent = mergeFlowLayoutIntent(inheritedLayoutIntent, element.layout);
        const effectiveLayout = resolveEffectiveFlowLayout(
          definition,
          element.layout,
          inheritedLayout,
          element.type === 'group' ? element.routing : undefined,
        );
        const shell =
          element.type === 'group'
            ? measureResolvedGroupShell(element.graph, context, graphOptions)
            : {
                minimumSize: { width: 0, height: 0 },
                contentInsets: { top: 0, right: 0, bottom: 0, left: 0 },
              };
        state.effectiveLayouts.set(element.id, effectiveLayout);
        state.elementMeasurements.set(element.id, { contentInsets: shell.contentInsets });

        const measuredElements = measureElements(
          element.elements,
          element.type === 'group' ? context.withScope(element.graph) : context,
          definition,
          graphOptions,
          effectiveLayout,
          layoutIntent,
          [...ancestorScopeIds, element.id],
          state,
          element.type === 'layout' && typeof element.source.itemWidth === 'number'
            ? element.source.itemWidth
            : undefined,
        );
        if (element.type === 'layout') {
          const finalElements = applyLayoutItemWidth(
            element.source,
            element.elements,
            measuredElements,
            context,
            state,
          );
          return {
            kind: 'layout',
            id: element.id,
            ...(element.rank === undefined ? {} : { rank: element.rank }),
            layout: effectiveLayout,
            placement: resolveEffectiveFlowPlacement(element.source, layoutIntent, definition),
            elements: finalElements,
          };
        }

        return {
          kind: 'group',
          id: element.id,
          ...(element.rank === undefined ? {} : { rank: element.rank }),
          minimumSize: shell.minimumSize,
          contentInsets: shell.contentInsets,
          layout: effectiveLayout,
          elements: measuredElements,
        };
      } catch (cause) {
        return measureFailure(element, cause);
      }
    }

    try {
      return measureEntity(
        element,
        fixedWidth === undefined
          ? element.graph
          : { ...element.graph, layout: { ...element.graph.layout, width: fixedWidth } },
        context,
        state,
      );
    } catch (cause) {
      return measureFailure(element, cause);
    }
  });

const commonScopeId = (
  sourceScopes: ReadonlyArray<string>,
  targetScopes: ReadonlyArray<string>,
): string | undefined => {
  let scopeId: string | undefined;
  const sharedLength = Math.min(sourceScopes.length, targetScopes.length);

  for (let index = 0; index < sharedLength; index += 1) {
    if (sourceScopes[index] !== targetScopes[index]) break;
    scopeId = sourceScopes[index];
  }

  return scopeId;
};

const relationInputs = (
  diagram: CanonicalFlowDiagram,
  context: CompositeCompileContext,
  graphOptions: GraphDefinitionRegistries,
  definition: FlowLayoutDefinition,
  rootLayout: CanonicalFlowLayoutOptions,
  state: MeasurementState,
): ReadonlyArray<InputFlowLayoutRelation> =>
  diagram.relations.map(relation => {
    const sourceScopes = state.scopePaths.get(relation.source.source.id) ?? [];
    const targetScopes = state.scopePaths.get(relation.source.target.id) ?? [];
    const scopeId = commonScopeId(sourceScopes, targetScopes);
    const scopeLayout = scopeId === undefined ? rootLayout : (state.effectiveLayouts.get(scopeId) ?? rootLayout);
    const routing = resolveEffectiveFlowLayout(definition, {}, scopeLayout, relation.routing).routing;
    const labelSize = measureRelationLabel(relation, context, graphOptions);
    const label = relation.source.label;
    const labelPlacement =
      label !== undefined && typeof label === 'object' && !Array.isArray(label)
        ? (({ text: _text, textColor: _textColor, font: _font, opacity: _opacity, ...geometry }) => geometry)(label)
        : undefined;

    return {
      source: relation.source.source,
      target: relation.source.target,
      direction: relation.graph.direction ?? 'forward',
      routing,
      ...(labelSize === undefined ? {} : { labelSize }),
      ...(labelPlacement === undefined ? {} : { labelPlacement }),
    };
  });

/**
 * 基于最终 Graph 注册表测量所有实体、分组外框与关系标签尺寸，求解容器宽高对齐约束并生成完整布局计算输入
 *
 * @param diagram 已解析的规范 Flow 流程图模型
 * @param context 当前复合组件编译上下文
 * @param definition 选定的 Flow 布局定义
 * @param options Graph 扩展定义配置
 * @returns 包含规范模型、布局计算输入与元素测量映射的完整测量快照
 * @throws {RetikzDiagramError} 实体、分组或标签探测失败时抛出 `DIAGRAM_FLOW_MEASUREMENT_FAILED`；宽高对齐约束无法满足时抛出 `DIAGRAM_FLOW_CONSTRAINT_UNSATISFIABLE`
 */
export const measureFlowDiagram = (
  diagram: CanonicalFlowDiagram,
  context: CompositeCompileContext,
  definition: FlowLayoutDefinition,
  options: GraphDefinitionOptions,
): FlowMeasurement => {
  const graphOptions = resolveGraphDefinitionOptions(options);
  const rootLayout = resolveEffectiveFlowLayout(definition, diagram.layout, undefined, diagram.routing);
  const state: MeasurementState = {
    elementMeasurements: new Map(),
    effectiveLayouts: new Map(),
    scopePaths: new Map(),
    entityContexts: new Map(),
  };
  const elements = measureElements(
    diagram.elements,
    context,
    definition,
    graphOptions,
    rootLayout,
    diagram.layout,
    [],
    state,
  );

  return {
    diagram,
    input: allocateFlowGroupHeights(
      diagram,
      allocateFlowContainerWidths(
        diagram,
        {
          layout: rootLayout,
          elements,
          relations: relationInputs(diagram, context, graphOptions, definition, rootLayout, state),
        },
        context,
        (element, width) => {
          try {
            const graph = { ...element.graph, layout: { ...element.graph.layout, width } };
            const first = measureEntity(element, graph, state.entityContexts.get(element.id)!, state);
            const correction = width - first.size.width;
            const result =
              Math.abs(correction) <= Number.EPSILON * 64 * Math.max(1, width, first.size.width)
                ? first
                : measureEntity(
                    element,
                    { ...graph, layout: { ...graph.layout, width: width + correction } },
                    state.entityContexts.get(element.id)!,
                    state,
                  );
            if (Math.abs(result.size.width - width) > Number.EPSILON * 64 * Math.max(1, width, result.size.width))
              throw new RetikzDiagramError({
                code: RetikzDiagramErrorCode.FlowConstraintUnsatisfiable,
                message: `Entity '${element.id}' cannot satisfy its allocated width.`,
                details: { path: element.path, relatedIds: [element.id] },
              });

            return result;
          } catch (cause) {
            return measureFailure(element, cause);
          }
        },
      ),
      context,
    ),
    elementMeasurements: state.elementMeasurements,
  };
};
