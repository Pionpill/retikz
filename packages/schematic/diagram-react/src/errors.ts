import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** `@retikz/diagram-react` 抛出的结构化错误码 */
export const RetikzDiagramReactErrorCode = {
  /** `<BranchDiagram>` 中出现非 `<BranchNode>` / `<Branch>` 的非法子节点 */
  BranchChildInvalid: 'DIAGRAM_REACT_BRANCH_CHILD_INVALID',
  /** 嵌套在 `<Layout>` 内部的 `<BranchDiagram>` 传入了仅独立模式支持的宿主属性 */
  BranchHostPropsInvalid: 'DIAGRAM_REACT_BRANCH_HOST_PROPS_INVALID',
  /** `<FlowDiagram>`、`<FlowGroup>` 或 `<FlowLayout>` 中出现非法子节点或互斥声明冲突 */
  FlowChildInvalid: 'DIAGRAM_REACT_FLOW_CHILD_INVALID',
  /** 嵌套在 `<Layout>` 内部的 `<FlowDiagram>` 传入了仅独立模式支持的宿主属性 */
  FlowHostPropsInvalid: 'DIAGRAM_REACT_FLOW_HOST_PROPS_INVALID',
} as const;

/** `@retikz/diagram-react` 结构化错误码取值 */
export type RetikzDiagramReactErrorCode = ValueOf<typeof RetikzDiagramReactErrorCode>;

/** `@retikz/diagram-react` 错误附带的结构化诊断详情 */
export type RetikzDiagramReactErrorDetails = Readonly<{
  /** 触发错误的组件名或输入槽位 */
  label: string;
  /** 违反的具体输入约束说明 */
  reason: string;
  /** 实际收到的非法子节点名称或宿主属性列表 */
  received?: ReadonlyArray<string>;
}>;

/** 构造 `RetikzDiagramReactError` 所需的配置参数 */
export type RetikzDiagramReactErrorOptions = RetikzErrorOptions<
  RetikzDiagramReactErrorCode,
  RetikzDiagramReactErrorDetails
>;

/** `@retikz/diagram-react` 抛出的统一结构化错误 */
export class RetikzDiagramReactError extends RetikzError<RetikzDiagramReactErrorCode, RetikzDiagramReactErrorDetails> {
  /**
   * 创建 Diagram React 结构化错误实例
   *
   * @param options 错误码、描述消息及诊断详情
   */
  constructor(options: RetikzDiagramReactErrorOptions) {
    super(options);
  }
}
