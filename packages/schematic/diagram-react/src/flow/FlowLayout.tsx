import type { InputFlowLayout } from '@retikz/diagram-vanilla/flow';
import type { FC, ReactNode } from 'react';

import { DiagramDisplayName } from '../display-name';
import type { FlowMarkerComponent } from './authoring';

type FlowLayoutMarkerProps<TLayout extends InputFlowLayout = InputFlowLayout> = TLayout extends InputFlowLayout
  ? Omit<TLayout, 'children'>
  : never;

/** `<FlowLayout>` 声明组件属性 */
export type FlowLayoutProps = FlowLayoutMarkerProps &
  Readonly<{
    /** 容器内包含的 `<FlowEntity>`、`<FlowEntities>`、`<FlowGroup>` 或 `<FlowLayout>` 子节点 */
    children?: ReactNode;
  }>;

const FlowLayoutComponent: FC<FlowLayoutProps> = () => null;

/** 在 `<FlowDiagram>` 内声明用于线性或网格固定排布的不可见 Flow 容器 */
export const FlowLayout = FlowLayoutComponent as FlowMarkerComponent<FlowLayoutProps>;

FlowLayout.displayName = DiagramDisplayName.FlowLayout;
FlowLayout.flowMarkerKind = 'layout';
