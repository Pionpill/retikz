import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Extension 包结构化错误码 */
export const RetikzExtensionErrorCode = {
  AuthoringInvalid: 'EXTENSION_AUTHORING_INVALID',
  GeometryInvalid: 'EXTENSION_GEOMETRY_INVALID',
  PipelineInvariant: 'EXTENSION_PIPELINE_INVARIANT',
  RegistryConflict: 'EXTENSION_REGISTRY_CONFLICT',
  /** 解析输入不满足领域约束 */
  ResolveInvalid: 'EXTENSION_RESOLVE_INVALID',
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
