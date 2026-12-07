import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Extension 包结构化错误码 */
export const RetikzExtensionErrorCode = {
  /** 作者输入不满足扩展声明约束 */
  AuthoringInvalid: 'EXTENSION_AUTHORING_INVALID',
  /** 轮廓、宽度、采样或端帽几何计算输入无效 */
  GeometryInvalid: 'EXTENSION_GEOMETRY_INVALID',
  /** 扩展编译管线内部不变量被破坏 */
  PipelineInvariant: 'EXTENSION_PIPELINE_INVARIANT',
  /** 扩展定义注册名重复或存在冲突 */
  RegistryConflict: 'EXTENSION_REGISTRY_CONFLICT',
  /** 解析输入不满足领域约束 */
  ResolveInvalid: 'EXTENSION_RESOLVE_INVALID',
  /** Schema 定义或校验结果违反内部不变量 */
  SchemaInvariant: 'EXTENSION_SCHEMA_INVARIANT',
} as const;

/** Extension 包结构化错误码取值 */
export type RetikzExtensionErrorCode = ValueOf<typeof RetikzExtensionErrorCode>;

/** Extension 包错误的构造参数 */
export type RetikzExtensionErrorOptions = RetikzErrorOptions<RetikzExtensionErrorCode>;

/** Extension 包在 authoring、几何和 lowering 阶段报告的结构化错误 */
export class RetikzExtensionError extends RetikzError<RetikzExtensionErrorCode> {
  /** 创建 Extension 包结构化错误 */
  constructor(options: RetikzExtensionErrorOptions) {
    super(options);
  }
}
