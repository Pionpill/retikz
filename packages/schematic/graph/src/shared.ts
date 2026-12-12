import type { ValueOf } from '@retikz/foundation';

/** Graph 复合元素的稳定命名空间 */
export const GRAPH_NAMESPACE = 'graph' as const;

/** Graph 正式元素的类型标识 */
export const GraphType = {
  /** 承载 Graph 默认配置与主题规则的根作用域 */
  Graph: 'graph',
  /** 可嵌套且带有可见外框的内容分组 */
  Group: 'group',
  /** 具有语义角色与状态的关系实体 */
  Entity: 'entity',
  /** 连接两个实体或分组的语义关系 */
  Relation: 'relation',
} as const;

/** Entity 内置语义角色 */
export const BuiltinEntityRole = {
  /** 主动参与、负责或提供能力的主体 */
  Participant: 'participant',
  /** 执行的工作、动作或处理过程 */
  Activity: 'activity',
  /** 触发点、边界或生命周期事件 */
  Event: 'event',
  /** 对象或系统持续所处的状态 */
  State: 'state',
  /** 控制流的分叉、汇合或同步节点 */
  Gateway: 'gateway',
  /** 被消费、产出或存储的资源对象 */
  Resource: 'resource',
  /** 抽象概念或知识对象 */
  Concept: 'concept',
} as const;

/** Relation 内置语义角色 */
export const BuiltinRelationRole = {
  /** 一般关联关系 */
  Association: 'association',
  /** 依赖关系 */
  Dependency: 'dependency',
  /** 泛化或继承关系 */
  Generalization: 'generalization',
  /** 数据或控制流动关系 */
  Flow: 'flow',
  /** 因果或影响关系 */
  Influence: 'influence',
} as const;

/** Entity 与 Relation 共享的语义状态 */
export const GraphStatus = {
  /** 失败、错误或无法继续 */
  Error: 'error',
  /** 成功、通过或运行健康 */
  Success: 'success',
  /** 存在风险、降级或需要关注 */
  Warning: 'warning',
  /** 已禁用或未启用 */
  Disabled: 'disabled',
} as const;

/** Graph 正式元素类型取值 */
export type GraphType = ValueOf<typeof GraphType>;

/** Entity 内置语义角色取值 */
export type BuiltinEntityRole = ValueOf<typeof BuiltinEntityRole>;

/** Relation 内置语义角色取值 */
export type BuiltinRelationRole = ValueOf<typeof BuiltinRelationRole>;

/** Graph 语义状态取值 */
export type GraphStatus = ValueOf<typeof GraphStatus>;
