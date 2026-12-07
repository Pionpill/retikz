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
  /** 解析输入不满足 Diagram 领域约束 */
  ResolveInvalid: 'DIAGRAM_RESOLVE_INVALID',
  /** Branch 节点或引用目标无效 */
  BranchReferenceInvalid: 'DIAGRAM_BRANCH_REFERENCE_INVALID',
  /** Branch 树或分支拓扑结构非法 */
  BranchTopologyInvalid: 'DIAGRAM_BRANCH_TOPOLOGY_INVALID',
  /** Branch 共享样式或视觉覆盖存在冲突 */
  BranchSharedStyleConflict: 'DIAGRAM_BRANCH_SHARED_STYLE_CONFLICT',
  /** Branch 元素尺寸测量失败 */
  BranchMeasurementFailed: 'DIAGRAM_BRANCH_MEASUREMENT_FAILED',
  /** Branch 布局求解输出不满足契约 */
  BranchLayoutOutputInvalid: 'DIAGRAM_BRANCH_LAYOUT_OUTPUT_INVALID',
  /** Branch 几何或关系物化失败 */
  BranchMaterializationFailed: 'DIAGRAM_BRANCH_MATERIALIZATION_FAILED',
  /** Flow 中出现重复的元素或分组 ID */
  FlowDuplicateId: 'DIAGRAM_FLOW_DUPLICATE_ID',
  /** Flow 引用的节点、分组或目标不存在 */
  FlowReferenceNotFound: 'DIAGRAM_FLOW_REFERENCE_NOT_FOUND',
  /** Flow 分组包含关系非法或形成环 */
  FlowContainmentInvalid: 'DIAGRAM_FLOW_CONTAINMENT_INVALID',
  /** Flow 关系端点声明无效 */
  FlowEndpointInvalid: 'DIAGRAM_FLOW_ENDPOINT_INVALID',
  /** Flow 布局尺寸或位置约束无法满足 */
  FlowConstraintUnsatisfiable: 'DIAGRAM_FLOW_CONSTRAINT_UNSATISFIABLE',
  /** 当前 Flow 布局策略不支持声明的能力或选项 */
  FlowLayoutCapabilityUnsupported: 'DIAGRAM_FLOW_LAYOUT_CAPABILITY_UNSUPPORTED',
  /** Flow 布局求解输出不满足契约 */
  FlowLayoutOutputInvalid: 'DIAGRAM_FLOW_LAYOUT_OUTPUT_INVALID',
  /** Flow 节点、分组或标签尺寸测量失败 */
  FlowMeasurementFailed: 'DIAGRAM_FLOW_MEASUREMENT_FAILED',
  /** Flow 贝塞尔曲线路由无法生成有效路径 */
  FlowBezierRouteUnavailable: 'DIAGRAM_FLOW_BEZIER_ROUTE_UNAVAILABLE',
  /** Flow 节点、分组或关系物化失败 */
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
