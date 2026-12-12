import type { InputFlowEntity } from '@retikz/diagram-vanilla/flow';
import type { FC } from 'react';

import { DiagramDisplayName } from '../display-name';
import type { FlowMarkerComponent } from './authoring';

/** `<FlowEntity>` 声明组件属性 */
export type FlowEntityProps = InputFlowEntity;

const FlowEntityComponent: FC<FlowEntityProps> = () => null;

/** 在 `<FlowDiagram>`、`<FlowGroup>` 或 `<FlowLayout>` 内声明单个 Flow 实体节点 */
export const FlowEntity = FlowEntityComponent as FlowMarkerComponent<FlowEntityProps>;

FlowEntity.displayName = DiagramDisplayName.FlowEntity;
FlowEntity.flowMarkerKind = 'entity';
