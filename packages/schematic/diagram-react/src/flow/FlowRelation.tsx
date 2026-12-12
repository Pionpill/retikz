import type { InputFlowRelation } from '@retikz/diagram-vanilla/flow';
import type { FC } from 'react';

import { DiagramDisplayName } from '../display-name';
import type { FlowMarkerComponent } from './authoring';

/** `<FlowRelation>` 声明组件属性 */
export type FlowRelationProps = InputFlowRelation;

const FlowRelationComponent: FC<FlowRelationProps> = () => null;

/** 在 `<FlowDiagram>` 根级声明单条 Flow 关系连线 */
export const FlowRelation = FlowRelationComponent as FlowMarkerComponent<FlowRelationProps>;

FlowRelation.displayName = DiagramDisplayName.FlowRelation;
FlowRelation.flowMarkerKind = 'relation';
