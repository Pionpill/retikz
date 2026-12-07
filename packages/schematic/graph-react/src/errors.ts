import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Graph React package 的稳定错误码 */
export const RetikzGraphReactErrorCode = {
  /** Entity children 超出 Node-compatible text */
  EntityChildInvalid: 'GRAPH_REACT_ENTITY_CHILD_INVALID',
  /** Entity canonical props 与 JSX sugar 冲突 */
  EntityInputInvalid: 'GRAPH_REACT_ENTITY_INPUT_INVALID',
  /** Relation route / way 与 JSX sugar 无效或冲突 */
  RelationInputInvalid: 'GRAPH_REACT_RELATION_INPUT_INVALID',
  /** embedded Graph 错误接收 standalone Layout 宿主属性 */
  GraphHostPropsInvalid: 'GRAPH_REACT_GRAPH_HOST_PROPS_INVALID',
} as const;

/** Graph React package 稳定错误码取值 */
export type RetikzGraphReactErrorCode = ValueOf<typeof RetikzGraphReactErrorCode>;

/** Graph React package 错误的结构化详情 */
export type RetikzGraphReactErrorDetails = Readonly<{
  /** 发生错误的 authoring slot 或 marker */
  label?: string;
  /** 期望的 child 类型 */
  expectedType?: string;
  /** 实际收到的 child 类型 */
  receivedType?: string;
  /** 期望的 child 数量 */
  expectedCount?: number;
  /** 实际收到的 child 数量 */
  receivedCount?: number;
  /** 违反的输入约束 */
  reason?: string;
}>;

/** 创建 Graph React package 错误所需的参数 */
export type RetikzGraphReactErrorOptions = RetikzErrorOptions<RetikzGraphReactErrorCode, RetikzGraphReactErrorDetails>;

/** Graph React package 的统一结构化错误 */
export class RetikzGraphReactError extends RetikzError<RetikzGraphReactErrorCode, RetikzGraphReactErrorDetails> {
  /** 创建 Graph React package 错误 */
  constructor(options: RetikzGraphReactErrorOptions) {
    super(options);
  }
}
