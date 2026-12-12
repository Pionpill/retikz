import type { InputFlowEntity } from '@retikz/diagram-vanilla/flow';
import type { FC } from 'react';

import { DiagramDisplayName } from '../display-name';
import type { FlowMarkerComponent } from './authoring';

/** `<FlowEntities>` 批量声明中的单项输入：字符串同时作为 `id` 与 `text`，对象形式提供完整配置 */
export type FlowEntityItem = string | InputFlowEntity;

/** `<FlowEntities>` 组件属性 */
export type FlowEntitiesProps = Readonly<{
  /** 按声明顺序展开的实体列表 */
  items: ReadonlyArray<FlowEntityItem>;
  /**
   * 设为 `true` 表示当前列表构成所属容器的完整实体清单，此时不可与同容器内的其他实体声明共存
   * @default false
   */
  complete?: boolean;
}>;

const FlowEntitiesComponent: FC<FlowEntitiesProps> = () => null;

/** 在 `<FlowDiagram>`、`<FlowGroup>` 或 `<FlowLayout>` 内按顺序批量声明多个 Flow 实体 */
export const FlowEntities = FlowEntitiesComponent as FlowMarkerComponent<FlowEntitiesProps>;

FlowEntities.displayName = DiagramDisplayName.FlowEntities;
FlowEntities.flowMarkerKind = 'entities';
