import type { InputFlowGroup } from '@retikz/diagram-vanilla/flow';
import type { FC, ReactNode } from 'react';

import { DiagramDisplayName } from '../display-name';
import type { FlowMarkerComponent } from './authoring';

type FlowGroupMarkerProps<TGroup extends InputFlowGroup = InputFlowGroup> = TGroup extends InputFlowGroup
  ? Omit<TGroup, 'children'>
  : never;

/** `<FlowGroup>` 声明组件属性 */
export type FlowGroupProps = FlowGroupMarkerProps &
  Readonly<{
    /** 分组内包含的 `<FlowEntity>`、`<FlowEntities>`、`<FlowGroup>` 或 `<FlowLayout>` 子节点 */
    children?: ReactNode;
  }>;

const FlowGroupComponent: FC<FlowGroupProps> = () => null;

/** 在 `<FlowDiagram>` 内声明带可见外框与自动布局能力的 Flow 分组容器 */
export const FlowGroup = FlowGroupComponent as FlowMarkerComponent<FlowGroupProps>;

FlowGroup.displayName = DiagramDisplayName.FlowGroup;
FlowGroup.flowMarkerKind = 'group';
