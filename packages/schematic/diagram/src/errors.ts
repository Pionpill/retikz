import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Diagram package 的稳定错误码 */
export const RetikzDiagramErrorCode = {
  /** 共享 Diagram Foundation 未得到布局放置结果 */
  FoundationCompositionFailed: 'DIAGRAM_FOUNDATION_COMPOSITION_FAILED',
  /** Provider definition 的名称重复 */
  ProviderDefinitionDuplicate: 'DIAGRAM_PROVIDER_DEFINITION_DUPLICATE',
  /** Provider definition 的配置无效 */
  ProviderDefinitionInvalid: 'DIAGRAM_PROVIDER_DEFINITION_INVALID',
  /** 引用的 provider definition 未注册 */
  ProviderDefinitionNotRegistered: 'DIAGRAM_PROVIDER_DEFINITION_NOT_REGISTERED',
  /** Provider definition 的回调执行或结果无效 */
  ProviderDefinitionCallbackFailed: 'DIAGRAM_PROVIDER_DEFINITION_CALLBACK_FAILED',
  ResolveInvalid: 'DIAGRAM_RESOLVE_INVALID',
  BranchReferenceInvalid: 'DIAGRAM_BRANCH_REFERENCE_INVALID',
  BranchTopologyInvalid: 'DIAGRAM_BRANCH_TOPOLOGY_INVALID',
  BranchSharedStyleConflict: 'DIAGRAM_BRANCH_SHARED_STYLE_CONFLICT',
  BranchMeasurementFailed: 'DIAGRAM_BRANCH_MEASUREMENT_FAILED',
  BranchLayoutOutputInvalid: 'DIAGRAM_BRANCH_LAYOUT_OUTPUT_INVALID',
  BranchMaterializationFailed: 'DIAGRAM_BRANCH_MATERIALIZATION_FAILED',
  FlowDuplicateId: 'DIAGRAM_FLOW_DUPLICATE_ID',
  FlowReferenceNotFound: 'DIAGRAM_FLOW_REFERENCE_NOT_FOUND',
  FlowContainmentInvalid: 'DIAGRAM_FLOW_CONTAINMENT_INVALID',
  FlowEndpointInvalid: 'DIAGRAM_FLOW_ENDPOINT_INVALID',
  FlowConstraintUnsatisfiable: 'DIAGRAM_FLOW_CONSTRAINT_UNSATISFIABLE',
  FlowLayoutCapabilityUnsupported: 'DIAGRAM_FLOW_LAYOUT_CAPABILITY_UNSUPPORTED',
  FlowLayoutOutputInvalid: 'DIAGRAM_FLOW_LAYOUT_OUTPUT_INVALID',
  FlowMeasurementFailed: 'DIAGRAM_FLOW_MEASUREMENT_FAILED',
  FlowBezierRouteUnavailable: 'DIAGRAM_FLOW_BEZIER_ROUTE_UNAVAILABLE',
  FlowMaterializationFailed: 'DIAGRAM_FLOW_MATERIALIZATION_FAILED',
} as const;

/** Diagram package 稳定错误码取值 */
export type RetikzDiagramErrorCode = ValueOf<typeof RetikzDiagramErrorCode>;

/** Diagram package 错误的结构化详情 */
type RetikzDiagramErrorDetails = Readonly<{
  /** 发生失败的能力域 */
  capability?: string;
  /** 无法注册或查找的定义键 */
  key?: string;
  /** 查找失败时当前可用的定义键 */
  availableKeys?: ReadonlyArray<string>;
  /** 具体失败原因，便于定位可修正的输入 */
  reason?: string;
  /** 错误字段在作者输入中的路径 */
  path?: ReadonlyArray<string | number>;
  /** 错误字段在 provider 输出中的路径 */
  outputPath?: ReadonlyArray<string | number>;
  /** 与失败有关的元素身份 */
  relatedIds?: ReadonlyArray<string>;
  /** 失败涉及的定义名称 */
  definition?: string;
  /** 当前定义未提供的必需能力 */
  missingCapabilities?: ReadonlyArray<string>;
  /** 发生错误的解析、布局、测量、物化或装配阶段 */
  stage?: 'resolve' | 'layout' | 'measure' | 'materialize' | 'assemble';
  /** 发生失败的 provider 标识 */
  providerKey?: string;
}>;

/** 创建 Diagram package 错误所需的参数 */
type RetikzDiagramErrorOptions = RetikzErrorOptions<RetikzDiagramErrorCode, RetikzDiagramErrorDetails>;

/** Diagram package 的统一结构化错误 */
export class RetikzDiagramError extends RetikzError<RetikzDiagramErrorCode, RetikzDiagramErrorDetails> {
  /** 创建 Diagram package 错误 */
  constructor(options: RetikzDiagramErrorOptions) {
    super(options);
  }
}
