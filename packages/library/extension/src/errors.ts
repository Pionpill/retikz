import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** 扩展包用于区分错误类别的结构化错误码常量 */
export const RetikzExtensionErrorCode = {
  /** 声明的扩展参数或配置不满足约束 */
  AuthoringInvalid: 'EXTENSION_AUTHORING_INVALID',
  /** 扩展几何计算输入无效，例如边界留白导致非正尺寸或轮廓、宽度、采样与端帽参数非法 */
  GeometryInvalid: 'EXTENSION_GEOMETRY_INVALID',
  /** 扩展编译管线的内部不变量被破坏 */
  PipelineInvariant: 'EXTENSION_PIPELINE_INVARIANT',
  /** 扩展定义注册名重复或存在冲突 */
  RegistryConflict: 'EXTENSION_REGISTRY_CONFLICT',
  /** 扩展在解析上下文或引用目标时遇到非法输入 */
  ResolveInvalid: 'EXTENSION_RESOLVE_INVALID',
  /** 扩展参数 Schema 定义或校验结果违反内部不变量 */
  SchemaInvariant: 'EXTENSION_SCHEMA_INVARIANT',
} as const;

/** 扩展包结构化错误码联合类型 */
export type RetikzExtensionErrorCode = ValueOf<typeof RetikzExtensionErrorCode>;

/** 构造 `RetikzExtensionError` 所需的错误码、消息与诊断详情参数 */
export type RetikzExtensionErrorOptions = RetikzErrorOptions<RetikzExtensionErrorCode>;

/** 扩展包在参数校验、几何计算、解析与编译下沉阶段抛出的结构化错误 */
export class RetikzExtensionError extends RetikzError<RetikzExtensionErrorCode> {
  /**
   * 创建扩展包结构化错误实例
   *
   * @param options 错误码、可读错误消息及可选上下文详情
   */
  constructor(options: RetikzExtensionErrorOptions) {
    super(options);
  }
}
