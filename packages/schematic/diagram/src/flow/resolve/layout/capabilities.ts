import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import type { FlowLayoutDefinition } from '../../contract';
import type { CanonicalFlowDiagram, CanonicalFlowElement } from '../flow';

type CapabilityEvidence = Readonly<{
  name: string;
  relatedIds: ReadonlyArray<string>;
}>;

type ElementScopeIndex = Readonly<{
  scopes: ReadonlyMap<string, ReadonlyArray<string>>;
  elementsById: ReadonlyMap<string, CanonicalFlowElement>;
}>;

const indexElementScopes = (diagram: CanonicalFlowDiagram): ElementScopeIndex => {
  const scopes = new Map<string, ReadonlyArray<string>>();
  const elementsById = new Map<string, CanonicalFlowElement>();

  const visit = (elements: ReadonlyArray<CanonicalFlowElement>, ancestors: ReadonlyArray<string>): void => {
    for (const element of elements) {
      scopes.set(element.id, ancestors);
      elementsById.set(element.id, element);
      if (element.type !== 'entity') visit(element.elements, [...ancestors, element.id]);
    }
  };

  visit(diagram.elements, []);

  return { scopes, elementsById };
};

const commonScope = (sourceScopes: ReadonlyArray<string>, targetScopes: ReadonlyArray<string>): string | undefined => {
  let result: string | undefined;
  const length = Math.min(sourceScopes.length, targetScopes.length);

  for (let index = 0; index < length; index += 1) {
    if (sourceScopes[index] !== targetScopes[index]) break;
    result = sourceScopes[index];
  }

  return result;
};

const hasDirectedCycle = (diagram: CanonicalFlowDiagram): boolean => {
  const edges = new Map<string, Array<string>>();

  const addEdge = (source: string, target: string): void => {
    const targets = edges.get(source) ?? [];
    targets.push(target);
    edges.set(source, targets);
  };

  for (const relation of diagram.relations) {
    const direction = relation.graph.direction;
    if (direction === 'forward') addEdge(relation.source.source.id, relation.source.target.id);
    if (direction === 'reverse') addEdge(relation.source.target.id, relation.source.source.id);
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();

  const visit = (id: string): boolean => {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;

    visiting.add(id);

    for (const target of edges.get(id) ?? []) {
      if (visit(target)) return true;
    }

    visiting.delete(id);
    visited.add(id);

    return false;
  };

  return [...edges.keys()].some(visit);
};

const pushEvidence = (evidence: Array<CapabilityEvidence>, name: string, relatedIds: ReadonlyArray<string>): void => {
  if (evidence.some(item => item.name === name)) return;
  evidence.push({ name, relatedIds });
};

const inheritedRoutingForScope = (
  diagram: CanonicalFlowDiagram,
  scopeId: string | undefined,
  sourceScopes: ReadonlyArray<string>,
  elementsById: ReadonlyMap<string, CanonicalFlowElement>,
) => {
  if (scopeId === undefined) return diagram.routing;

  const scopeIndex = sourceScopes.indexOf(scopeId);

  for (let index = scopeIndex; index >= 0; index -= 1) {
    const element = elementsById.get(sourceScopes[index]);
    if (element?.type === 'group' && element.routing !== undefined) return element.routing;
  }

  return diagram.routing;
};

/** 根据规范 Flow 模型分析本次编译实际依赖的布局能力项与涉及元素 */
const deriveFlowLayoutCapabilities = (
  definition: FlowLayoutDefinition,
  diagram: CanonicalFlowDiagram,
): ReadonlyArray<CapabilityEvidence> => {
  const evidence: Array<CapabilityEvidence> = [];
  const index = indexElementScopes(diagram);
  const scopeIds = [...index.elementsById].filter(([, element]) => element.type !== 'entity').map(([id]) => id);
  if (scopeIds.length > 0) pushEvidence(evidence, 'compoundScopes', scopeIds);

  for (const element of index.elementsById.values()) {
    if (element.type === 'layout' && !definition.capabilities.placementKinds.includes(element.source.kind)) {
      pushEvidence(evidence, `placement:${element.source.kind}`, [element.id]);
    }
  }

  const unorderedPairs = new Map<string, Readonly<{ count: number; relatedIds: ReadonlyArray<string> }>>();

  for (const relation of diagram.relations) {
    if (
      [relation.source.source, relation.source.target].some(
        endpoint => endpoint.side !== undefined || endpoint.anchor !== undefined || endpoint.overlap === 'separate',
      )
    )
      pushEvidence(evidence, 'endpointPlacement', [relation.source.source.id, relation.source.target.id]);

    const relationEndpointIds = [relation.source.source.id, relation.source.target.id];
    const sourceScopes = index.scopes.get(relation.source.source.id) ?? [];
    const targetScopes = index.scopes.get(relation.source.target.id) ?? [];
    const sourceElement = index.elementsById.get(relation.source.source.id);
    const targetElement = index.elementsById.get(relation.source.target.id);
    if (sourceElement?.type === 'group' || targetElement?.type === 'group') {
      pushEvidence(evidence, 'groupEndpoints', relationEndpointIds);
    }

    const sourceOwner = sourceScopes.at(-1);
    const targetOwner = targetScopes.at(-1);
    if (sourceOwner !== targetOwner) {
      pushEvidence(evidence, 'crossScopeRelations', relationEndpointIds);
    }

    if (relation.source.source.id === relation.source.target.id) {
      pushEvidence(evidence, 'selfLoops', relationEndpointIds);
    }

    if (relation.source.label !== undefined) pushEvidence(evidence, 'relationLabels', relationEndpointIds);
    const direction = relation.graph.direction ?? 'forward';
    if (!definition.capabilities.relationDirections.includes(direction)) {
      pushEvidence(evidence, `direction:${direction}`, relationEndpointIds);
    }

    const scopeId = commonScope(sourceScopes, targetScopes);
    const scopeRouting = inheritedRoutingForScope(diagram, scopeId, sourceScopes, index.elementsById);
    const routingKind = relation.routing?.kind ?? scopeRouting?.kind ?? definition.defaults.routing.kind;
    const routingCapability = definition.capabilities.routing.find(item => item.kind === routingKind);
    if (routingCapability === undefined) {
      pushEvidence(evidence, `routing:${routingKind}`, relationEndpointIds);
    }

    if (routingCapability !== undefined && 'modes' in routingCapability) {
      const authored = relation.routing;
      const mode = authored !== undefined && ('control' in authored || 'control1' in authored) ? 'explicit' : 'auto';
      if (!routingCapability.modes.includes(mode))
        pushEvidence(evidence, `routing:${routingKind}:${mode}`, relationEndpointIds);
    }

    const pair = JSON.stringify([relation.source.source.id, relation.source.target.id].sort());
    const pairRelations = unorderedPairs.get(pair);
    unorderedPairs.set(pair, { count: (pairRelations?.count ?? 0) + 1, relatedIds: relationEndpointIds });
  }

  const parallel = [...unorderedPairs.values()].find(item => item.count > 1);
  if (parallel !== undefined) pushEvidence(evidence, 'parallelRelations', parallel.relatedIds);
  if (hasDirectedCycle(diagram)) {
    pushEvidence(
      evidence,
      'cycles',
      diagram.relations
        .filter(relation => relation.graph.direction === 'forward' || relation.graph.direction === 'reverse')
        .flatMap(relation => [relation.source.source.id, relation.source.target.id]),
    );
  }

  return evidence;
};

/**
 * 在调用布局回调前校验选定的 `FlowLayoutDefinition` 覆盖当前流程图所需的全部结构、方向与路由能力
 *
 * @param definition 选定的 Flow 布局定义
 * @param diagram 已解析的规范 Flow 流程图模型
 * @throws {RetikzDiagramError} 存在未支持的能力项时抛出 `DIAGRAM_FLOW_LAYOUT_CAPABILITY_UNSUPPORTED`，并在详情中列出缺失能力与相关元素 `id`
 */
export const assertFlowLayoutCapabilities = (definition: FlowLayoutDefinition, diagram: CanonicalFlowDiagram): void => {
  const required = deriveFlowLayoutCapabilities(definition, diagram);
  const unsupported = required.filter(requirement => {
    const capability = requirement.name;
    if (capability.startsWith('direction:') || capability.startsWith('routing:') || capability.startsWith('placement:'))
      return true;

    return !definition.capabilities[
      capability as keyof Omit<typeof definition.capabilities, 'relationDirections' | 'routing' | 'placementKinds'>
    ];
  });
  if (unsupported.length === 0) return;

  throw new RetikzDiagramError({
    code: RetikzDiagramErrorCode.FlowLayoutCapabilityUnsupported,
    message: `Flow Layout '${definition.name}' does not support the required capabilities.`,
    details: {
      capability: 'flow-layout',
      definition: definition.name,
      missingCapabilities: unsupported.map(item => item.name),
      relatedIds: [...new Set(unsupported.flatMap(item => item.relatedIds))],
    },
  });
};
