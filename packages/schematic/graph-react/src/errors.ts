import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** `@retikz/graph-react` 抛出的结构化错误码 */
export const RetikzGraphReactErrorCode = {
  /** `Entity` 的 JSX 子节点包含非文本元素或不受支持的组件包装 */
  EntityChildInvalid: 'GRAPH_REACT_ENTITY_CHILD_INVALID',
  /** `Entity` 同时传入了 `text` 属性与 JSX 文本子节点 */
  EntityInputInvalid: 'GRAPH_REACT_ENTITY_INPUT_INVALID',
  /** `Relation` 的路由声明无效，或同时混用了 `route`/`way` 与 JSX `Step` 子节点 */
  RelationInputInvalid: 'GRAPH_REACT_RELATION_INPUT_INVALID',
  /** 嵌套在 `<Layout>` 内部的 `<Graph>` 传入了仅独立模式支持的宿主属性 */
  GraphHostPropsInvalid: 'GRAPH_REACT_GRAPH_HOST_PROPS_INVALID',
} as const;

/** `@retikz/graph-react` 结构化错误码取值 */
export type RetikzGraphReactErrorCode = ValueOf<typeof RetikzGraphReactErrorCode>;

/** `@retikz/graph-react` 错误附带的结构化诊断详情 */
export type RetikzGraphReactErrorDetails = Readonly<{
  /** 触发错误的组件名或输入槽位 */
  label?: string;
  /** 期望收到的子节点类型 */
  expectedType?: string;
  /** 实际收到的子节点类型 */
  receivedType?: string;
  /** 期望收到的子节点数量 */
  expectedCount?: number;
  /** 实际收到的子节点数量 */
  receivedCount?: number;
  /** 违反的具体输入约束说明 */
  reason?: string;
}>;

/** 构造 `RetikzGraphReactError` 所需的配置参数 */
export type RetikzGraphReactErrorOptions = RetikzErrorOptions<RetikzGraphReactErrorCode, RetikzGraphReactErrorDetails>;

/** `@retikz/graph-react` 抛出的统一结构化错误 */
export class RetikzGraphReactError extends RetikzError<RetikzGraphReactErrorCode, RetikzGraphReactErrorDetails> {
  /**
   * 创建 Graph React 结构化错误实例
   *
   * @param options 错误码、描述消息及可选诊断详情
   */
  constructor(options: RetikzGraphReactErrorOptions) {
    super(options);
  }
}
