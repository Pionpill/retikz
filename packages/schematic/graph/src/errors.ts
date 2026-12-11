import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** `@retikz/graph` 抛出的结构化错误码 */
export const RetikzGraphErrorCode = {
  /** 同一注册键重复定义了扩展项 */
  ProviderDefinitionDuplicate: 'GRAPH_PROVIDER_DEFINITION_DUPLICATE',
  /** 同一次编译中同一注册键收到了相互冲突的定义 */
  ProviderDefinitionConflict: 'GRAPH_PROVIDER_DEFINITION_CONFLICT',
  /** 引用了尚未注册的实体、关系、谓词或主题键 */
  ProviderDefinitionNotRegistered: 'GRAPH_PROVIDER_DEFINITION_NOT_REGISTERED',
  /** 自定义扩展回调抛出异常或返回了无效结果 */
  ProviderDefinitionCallbackFailed: 'GRAPH_PROVIDER_DEFINITION_CALLBACK_FAILED',
  /** Graph 输入数据与当前注册定义或引用上下文不匹配 */
  ResolveInvalid: 'GRAPH_RESOLVE_INVALID',
  /** Graph 编译阶段的内部不变量未满足 */
  CompileInvariant: 'GRAPH_COMPILE_INVARIANT',
  /** Relation 输入中未提供有效来源，或同时提供了相互冲突的来源字段 */
  RelationInputInvalid: 'GRAPH_RELATION_INPUT_INVALID',
} as const;

/** `@retikz/graph` 结构化错误码取值 */
export type RetikzGraphErrorCode = ValueOf<typeof RetikzGraphErrorCode>;

/** `@retikz/graph` 错误附带的结构化诊断详情 */
export type RetikzGraphErrorDetails = Readonly<{
  /** 触发错误的 Graph 能力类别（如实体角色、关系子类型或主题） */
  capability?: string;
  /** 触发错误的注册键或配置键 */
  key?: string;
  /** 当前注册表中可供选择的已注册键列表 */
  availableKeys?: ReadonlyArray<string>;
  /** 关联的 Graph 元素 `id` */
  nodeId?: string;
  /** 具体的校验失败原因或被违反的约束 */
  reason?: string;
}>;

/** 构造 `RetikzGraphError` 所需的配置参数 */
export type RetikzGraphErrorOptions = RetikzErrorOptions<RetikzGraphErrorCode, RetikzGraphErrorDetails>;

/** `@retikz/graph` 抛出的统一结构化错误 */
export class RetikzGraphError extends RetikzError<RetikzGraphErrorCode, RetikzGraphErrorDetails> {
  /**
   * 创建 Graph 结构化错误实例
   *
   * @param options 错误码、描述消息及可选诊断详情
   */
  constructor(options: RetikzGraphErrorOptions) {
    super(options);
  }
}
