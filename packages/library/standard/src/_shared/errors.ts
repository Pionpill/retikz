import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Standard 包结构化错误码枚举 */
export const RetikzStandardErrorCode = {
  /** 调用方输入或标识引用不满足组件声明约束 */
  AuthoringInvalid: 'STANDARD_AUTHORING_INVALID',
  /** 组件几何参数或计算结果无效 */
  GeometryInvalid: 'STANDARD_GEOMETRY_INVALID',
  /** 组件编译管线内部不变量被破坏 */
  PipelineInvariant: 'STANDARD_PIPELINE_INVARIANT',
  /** 标准组件注册名重复或存在冲突 */
  RegistryConflict: 'STANDARD_REGISTRY_CONFLICT',
  /** 解析输入不满足领域约束 */
  ResolveInvalid: 'STANDARD_RESOLVE_INVALID',
  /** Schema 枚举或结构前提违反内部不变量 */
  SchemaInvariant: 'STANDARD_SCHEMA_INVARIANT',
} as const;

/** Standard 包结构化错误码取值 */
export type RetikzStandardErrorCode = ValueOf<typeof RetikzStandardErrorCode>;

/** Standard 包错误的构造参数 */
export type RetikzStandardErrorOptions = RetikzErrorOptions<RetikzStandardErrorCode>;

/** Standard 包在输入校验、几何计算、组件注册与编译展开阶段抛出的结构化错误 */
export class RetikzStandardError extends RetikzError<RetikzStandardErrorCode> {
  /**
   * 创建 Standard 包结构化错误实例
   * @param options 错误码、描述消息、结构化详情与可选原因
   */
  constructor(options: RetikzStandardErrorOptions) {
    super(options);
  }
}
