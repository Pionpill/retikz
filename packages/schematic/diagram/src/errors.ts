import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** `@retikz/diagram` 抛出的结构化错误码 */
export const RetikzDiagramErrorCode = {
  /** Diagram 共享外框装配未能获取有效的布局放置结果 */
  FoundationCompositionFailed: 'DIAGRAM_FOUNDATION_COMPOSITION_FAILED',
  /** 同一注册键重复定义了扩展项 */
  ProviderDefinitionDuplicate: 'DIAGRAM_PROVIDER_DEFINITION_DUPLICATE',
  /** 扩展定义的配置字段或能力声明无效 */
  ProviderDefinitionInvalid: 'DIAGRAM_PROVIDER_DEFINITION_INVALID',
  /** 引用了尚未注册的主题、布局或扩展定义 */
  ProviderDefinitionNotRegistered: 'DIAGRAM_PROVIDER_DEFINITION_NOT_REGISTERED',
  /** 扩展定义的回调抛出异常或返回了无效结果 */
  ProviderDefinitionCallbackFailed: 'DIAGRAM_PROVIDER_DEFINITION_CALLBACK_FAILED',
  /** 输入数据不满足 Diagram 领域约束 */
  ResolveInvalid: 'DIAGRAM_RESOLVE_INVALID',
  /** Branch 节点或目标引用无效 */
  BranchReferenceInvalid: 'DIAGRAM_BRANCH_REFERENCE_INVALID',
  /** Branch 分支拓扑结构非法 */
  BranchTopologyInvalid: 'DIAGRAM_BRANCH_TOPOLOGY_INVALID',
  /** Branch 共享样式或视觉覆盖存在冲突 */
  BranchSharedStyleConflict: 'DIAGRAM_BRANCH_SHARED_STYLE_CONFLICT',
  /** Branch 元素尺寸测量失败 */
  BranchMeasurementFailed: 'DIAGRAM_BRANCH_MEASUREMENT_FAILED',
  /** Branch 布局求解输出不满足契约 */
  BranchLayoutOutputInvalid: 'DIAGRAM_BRANCH_LAYOUT_OUTPUT_INVALID',
  /** Branch 几何或关系物化失败 */
  BranchMaterializationFailed: 'DIAGRAM_BRANCH_MATERIALIZATION_FAILED',
  /** Flow 中出现重复的元素、分组或布局容器 `id` */
  FlowDuplicateId: 'DIAGRAM_FLOW_DUPLICATE_ID',
  /** Flow 引用的元素、分组或目标不存在 */
  FlowReferenceNotFound: 'DIAGRAM_FLOW_REFERENCE_NOT_FOUND',
  /** Flow 包含关系非法或存在循环嵌套 */
  FlowContainmentInvalid: 'DIAGRAM_FLOW_CONTAINMENT_INVALID',
  /** Flow 关系端点声明无效 */
  FlowEndpointInvalid: 'DIAGRAM_FLOW_ENDPOINT_INVALID',
  /** Flow 布局尺寸或位置约束无法满足 */
  FlowConstraintUnsatisfiable: 'DIAGRAM_FLOW_CONSTRAINT_UNSATISFIABLE',
  /** 当前 Flow 布局定义不支持输入所需的能力或路由选项 */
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

/** `@retikz/diagram` 结构化错误码取值 */
export type RetikzDiagramErrorCode = ValueOf<typeof RetikzDiagramErrorCode>;

/** `@retikz/diagram` 错误附带的结构化诊断详情 */
type RetikzDiagramErrorDetails = Readonly<{
  /** 触发错误的能力类别 */
  capability?: string;
  /** 触发错误的注册键或查找键 */
  key?: string;
  /** 查找失败时当前可供选择的已注册键列表 */
  availableKeys?: ReadonlyArray<string>;
  /** 具体失败原因或被违反的约束 */
  reason?: string;
  /** 触发错误的字段在原始输入中的路径 */
  path?: ReadonlyArray<string | number>;
  /** 触发错误的字段在提供者输出中的路径 */
  outputPath?: ReadonlyArray<string | number>;
  /** 关联的元素或分组 `id` 列表 */
  relatedIds?: ReadonlyArray<string>;
  /** 涉及的扩展定义名称 */
  definition?: string;
  /** 当前布局或扩展定义缺少的必需能力列表 */
  missingCapabilities?: ReadonlyArray<string>;
  /** 发生错误的编译阶段 */
  stage?: 'resolve' | 'layout' | 'measure' | 'materialize' | 'assemble';
  /** 触发错误的依赖提供者标识 */
  providerKey?: string;
}>;

/** 构造 `RetikzDiagramError` 所需的配置参数 */
type RetikzDiagramErrorOptions = RetikzErrorOptions<RetikzDiagramErrorCode, RetikzDiagramErrorDetails>;

/** `@retikz/diagram` 抛出的统一结构化错误 */
export class RetikzDiagramError extends RetikzError<RetikzDiagramErrorCode, RetikzDiagramErrorDetails> {
  /**
   * 创建 Diagram 结构化错误实例
   *
   * @param options 错误码、描述消息及可选诊断详情
   */
  constructor(options: RetikzDiagramErrorOptions) {
    super(options);
  }
}
