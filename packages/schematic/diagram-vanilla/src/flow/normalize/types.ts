import type { IRFlowDiagram, IRFlowEntity, IRFlowGroup, IRFlowLayout, IRFlowRelation } from '@retikz/diagram/flow';

/** Flow 实体的 Vanilla 编写输入 */
export type InputFlowEntity = IRFlowEntity;

/** Flow 可见分组的 Vanilla 编写输入 */
export type InputFlowGroup = IRFlowGroup;

/** Flow 固定排列容器的 Vanilla 编写输入 */
export type InputFlowLayout = IRFlowLayout;

/** Flow 关系的 Vanilla 编写输入 */
export type InputFlowRelation = IRFlowRelation;

/** Flow 流程图的 Vanilla 编写输入（省略自动填充的 `namespace` 与 `type`） */
export type InputFlowDiagram = Omit<IRFlowDiagram, 'namespace' | 'type'>;
