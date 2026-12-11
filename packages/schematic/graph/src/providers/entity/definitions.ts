import type { EntityRoleDefinition } from '../../contract';
import { defineEntityRole } from '../../contract';
import { BuiltinEntityRole } from '../../shared';

/** 内置 `participant` 实体角色定义，采用六边形表示主动参与或提供能力的主体 */
export const participantEntityRoleDefinition = defineEntityRole({
  role: BuiltinEntityRole.Participant,
  description: '主动参与、负责或提供能力的主体',
  shape: { type: 'hexagon' },
  padding: { x: 0, y: 8 },
  minimumSize: { width: 72, height: 36 },
});

/** 内置 `activity` 实体角色定义，采用圆角矩形表示工作、动作或处理过程 */
export const activityEntityRoleDefinition = defineEntityRole({
  role: BuiltinEntityRole.Activity,
  description: '发生的工作、动作或转换过程',
  shape: 'rectangle',
  cornerRadius: 6,
  padding: 8,
});

/** 内置 `event` 实体角色定义，采用圆形表示触发点、边界或生命周期事件 */
export const eventEntityRoleDefinition = defineEntityRole({
  role: BuiltinEntityRole.Event,
  description: '发生点、边界或生命周期事件',
  shape: 'circle',
  padding: 6,
  minimumSize: { width: 32, height: 32 },
});

/** 内置 `state` 实体角色定义，采用胶囊形矩形表示对象持续所处的状态 */
export const stateEntityRoleDefinition = defineEntityRole({
  role: BuiltinEntityRole.State,
  description: '对象或系统持续存在的条件',
  shape: 'rectangle',
  cornerRadius: 999,
  padding: { x: 12, y: 8 },
  minimumSize: { width: 56, height: 28 },
});

/** 内置 `gateway` 实体角色定义，采用菱形表示控制流分叉、汇合或同步节点 */
export const gatewayEntityRoleDefinition = defineEntityRole({
  role: BuiltinEntityRole.Gateway,
  description: '具有语义的控制分叉、汇合或同步',
  shape: { type: 'diamond', params: { aspectRatio: 1.8 } },
  padding: { x: 6, y: 4 },
});

/** 内置 `resource` 实体角色定义，采用竖直圆柱形表示被消费、产出或存储的资源 */
export const resourceEntityRoleDefinition = defineEntityRole({
  role: BuiltinEntityRole.Resource,
  description: '被使用、产生或存储的对象',
  shape: { type: 'ellipticCapsule', params: { axis: 'vertical', capDepth: 8 } },
  padding: { x: 10, y: 0 },
  minimumSize: { width: 56, height: 0 },
});

/** 内置 `concept` 实体角色定义，采用椭圆形表示抽象概念或知识对象 */
export const conceptEntityRoleDefinition = defineEntityRole({
  role: BuiltinEntityRole.Concept,
  description: '抽象知识对象',
  shape: 'ellipse',
  padding: { x: 8, y: 6 },
  minimumSize: { width: 56, height: 36 },
});

/** 按固定顺序排列的全部内置实体角色定义 */
export const BUILTIN_ENTITY_ROLE_DEFINITIONS: ReadonlyArray<EntityRoleDefinition> = Object.freeze([
  participantEntityRoleDefinition,
  activityEntityRoleDefinition,
  eventEntityRoleDefinition,
  stateEntityRoleDefinition,
  gatewayEntityRoleDefinition,
  resourceEntityRoleDefinition,
  conceptEntityRoleDefinition,
]);
