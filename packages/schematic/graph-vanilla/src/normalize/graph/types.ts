import type { IRNodeTarget } from '@retikz/core';
import type {
  IRGraphRelationRouteStep,
  EntityCreateOptions,
  GraphCreateOptions,
  GroupCreateOptions,
  RelationCreateOptions,
} from '@retikz/graph';
import type { WayDSL, InputChild } from '@retikz/vanilla';

/**
 * 从输入类型中移除 `type` 判别字段，同时对联合类型按各分支分布处理
 *
 * @template TInput 待移除 `type` 字段的输入类型
 */
export type WithoutInputType<TInput> = TInput extends unknown ? Omit<TInput, 'type'> : never;

/** Graph 实体的 Vanilla 编写输入 */
export type InputEntity = EntityCreateOptions &
  Readonly<{
    /** 实体输入判别值 */
    type: 'entity';
  }>;

/** 关系端点的 Vanilla 编写输入，支持直接填写节点 `id` 字符串或完整 `IRNodeTarget` 对象 */
export type InputRelationEndpoint = string | IRNodeTarget;

type InputRelationFields = Omit<RelationCreateOptions, 'route' | 'source' | 'target'> &
  Readonly<{
    source: InputRelationEndpoint;
    target: InputRelationEndpoint;
  }>;

/** 使用显式 Core `route` 步骤（或省略以直连端点）的关系输入变体 */
export type InputRelationRoute = Readonly<{
  /** 关系输入判别值 */
  type: 'relation';
  /** 显式 Core 路径步骤序列；省略时默认直连起止端点 */
  route?: Array<IRGraphRelationRouteStep>;
  /** 与 `route` 互斥，此变体中不可同时提供 `way` */
  way?: never;
}>;

/** 使用 `WayDSL` 简写并在归一化阶段展开为 `route` 的关系输入变体 */
export type InputRelationWay = Readonly<{
  /** 关系输入判别值 */
  type: 'relation';
  /** 与 `way` 互斥，此变体中不可同时提供 `route` */
  route?: never;
  /** 路径简写表达式，将在归一化时展开为完整 `route` 步骤序列 */
  way: WayDSL;
}>;

/** Graph 关系的 Vanilla 编写输入 */
export type InputRelation = InputRelationFields & (InputRelationRoute | InputRelationWay);

/** Graph 分组的 Vanilla 编写输入，支持在 `children` 中混写 Vanilla 简写子元素 */
export type InputGroup = Omit<GroupCreateOptions, 'children'> &
  Readonly<{
    /** 可选的分组输入判别值 */
    type?: 'group';
    /** 分组内按声明顺序排列的子元素 */
    children?: ReadonlyArray<InputGraphChild>;
  }>;

/** Graph 根节点的 Vanilla 编写输入，支持在 `children` 中混写 Vanilla 简写子元素 */
export type InputGraph = Omit<GraphCreateOptions, 'children'> &
  Readonly<{
    /** 可选的图根输入判别值 */
    type?: 'graph';
    /** 共享当前 Graph 局部上下文的子元素 */
    children?: ReadonlyArray<InputGraphChild>;
  }>;

/** 可直接书写在 `Graph` 或 `Group` 的 `children` 中的 Graph 语义元素输入 */
export type InputGraphMember =
  | (InputGraph &
      Readonly<{
        /** 嵌套 Graph 节点判别值 */
        type: 'graph';
      }>)
  | (InputGroup &
      Readonly<{
        /** 嵌套 Group 节点判别值 */
        type: 'group';
      }>)
  | InputEntity
  | InputRelation;

/** `Graph` 容器允许的混合子元素输入（Graph 语义元素或任意 Core / 嵌入子元素） */
export type InputGraphChild = InputGraphMember | InputChild;

/** `Group` 容器允许的混合子元素输入 */
export type InputGroupChild = InputGraphChild;
