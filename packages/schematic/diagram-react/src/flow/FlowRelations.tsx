import type { InputFlowRelation } from '@retikz/diagram-vanilla/flow';
import type { FC } from 'react';

import { DiagramDisplayName } from '../display-name';
import type { FlowMarkerComponent } from './authoring';

/** `<FlowRelations>` 批量声明中的单项输入：二元组 `[source, target]` 简写或完整关系配置对象 */
export type FlowRelationItem = readonly [source: string, target: string] | InputFlowRelation;

/** `<FlowRelations>` 组件属性 */
export type FlowRelationsProps = Readonly<{
  /** 按声明顺序展开的关系列表 */
  items: ReadonlyArray<FlowRelationItem>;
  /**
   * 设为 `true` 表示当前列表构成流程图的完整关系清单，此时不可与其他关系声明共存
   * @default false
   */
  complete?: boolean;
}>;

const FlowRelationsComponent: FC<FlowRelationsProps> = () => null;

/** 在 `<FlowDiagram>` 根级按顺序批量声明多条 Flow 关系连线 */
export const FlowRelations = FlowRelationsComponent as FlowMarkerComponent<FlowRelationsProps>;

FlowRelations.displayName = DiagramDisplayName.FlowRelations;
FlowRelations.flowMarkerKind = 'relations';
