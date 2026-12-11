import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** `@retikz/graph-vanilla` 抛出的结构化错误码 */
export const RetikzGraphVanillaErrorCode = {
  /** 关系 `way` 路径步骤中包含标签，需改为通过关系的 `labels` 字段声明 */
  RelationRouteInvalid: 'GRAPH_VANILLA_RELATION_ROUTE_INVALID',
  /** Graph 提供者目录中缺少某项必需的传递依赖 */
  ProviderDependencyMissing: 'GRAPH_VANILLA_PROVIDER_DEPENDENCY_MISSING',
  /** 包含嵌套扩展或运行时输入的子元素需在 `normalizeScene` 上下文中归一化 */
  NormalizeSceneRequired: 'GRAPH_VANILLA_NORMALIZE_SCENE_REQUIRED',
  /** Graph 提供者目录中缺少指定的根提供者 */
  ProviderMissing: 'GRAPH_VANILLA_PROVIDER_MISSING',
} as const;

/** `@retikz/graph-vanilla` 结构化错误码取值 */
export type RetikzGraphVanillaErrorCode = ValueOf<typeof RetikzGraphVanillaErrorCode>;

/** `@retikz/graph-vanilla` 错误附带的结构化诊断详情 */
export type RetikzGraphVanillaErrorDetails = Readonly<{
  /** 触发错误的输入槽位或路径标签 */
  label?: string;
  /** 缺失的提供者依赖标识 */
  dependency?: string;
  /** 期望收到的子节点类型 */
  expectedType?: string;
  /** 实际收到的子节点类型 */
  receivedType?: string;
  /** 期望收到的子节点数量 */
  expectedCount?: number;
  /** 实际收到的子节点数量 */
  receivedCount?: number;
  /** 缺失的根提供者标识 */
  provider?: string;
}>;

/** 构造 `RetikzGraphVanillaError` 所需的配置参数 */
export type RetikzGraphVanillaErrorOptions = RetikzErrorOptions<
  RetikzGraphVanillaErrorCode,
  RetikzGraphVanillaErrorDetails
>;

/** `@retikz/graph-vanilla` 抛出的统一结构化错误 */
export class RetikzGraphVanillaError extends RetikzError<RetikzGraphVanillaErrorCode, RetikzGraphVanillaErrorDetails> {
  /**
   * 创建 Graph Vanilla 结构化错误实例
   *
   * @param options 错误码、描述消息及可选诊断详情
   */
  constructor(options: RetikzGraphVanillaErrorOptions) {
    super(options);
  }
}
