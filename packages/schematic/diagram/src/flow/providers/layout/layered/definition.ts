import type { FlowLayoutDefinition } from '../../../contract';
import { defineFlowLayout } from '../../../contract';
import { FlowRoutingKind } from '../../../shared';
import { layoutLayeredFlow } from './layout';

/** 内置 `layered` 分层自动布局定义，支持复合分组、固定排列容器、有向环与多种路由策略 */
export const layeredFlowLayoutDefinition: FlowLayoutDefinition = defineFlowLayout({
  name: 'layered',
  description: 'Deterministic hierarchical layout for compound directed Flow diagrams.',
  capabilities: {
    placementKinds: ['linear', 'grid'],
    compoundScopes: true,
    groupEndpoints: true,
    crossScopeRelations: true,
    cycles: true,
    selfLoops: false,
    endpointPlacement: true,
    parallelRelations: true,
    relationLabels: true,
    relationDirections: ['none', 'forward', 'reverse', 'both'],
    routing: Object.values(FlowRoutingKind).map(kind =>
      kind === 'curve' || kind === 'cubic' ? { kind, modes: ['auto', 'explicit'] } : { kind },
    ),
  },
  defaults: {
    direction: 'right',
    nodeGap: 48,
    rankGap: 48,
    placementGap: { horizontal: 48, vertical: 32 },
    routing: { kind: 'straight', orthogonalCornerRadius: 8 },
  },
  layout: layoutLayeredFlow,
});
