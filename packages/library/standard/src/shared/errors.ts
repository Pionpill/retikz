import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Standard 包结构化错误码 */
export const RetikzStandardErrorCode = {
  AuthoringInvalid: 'STANDARD_AUTHORING_INVALID',
  GeometryInvalid: 'STANDARD_GEOMETRY_INVALID',
  PipelineInvariant: 'STANDARD_PIPELINE_INVARIANT',
  RegistryConflict: 'STANDARD_REGISTRY_CONFLICT',
  /** 解析输入不满足领域约束 */
  ResolveInvalid: 'STANDARD_RESOLVE_INVALID',
  SchemaInvariant: 'STANDARD_SCHEMA_INVARIANT',
} as const;

/** Standard 包结构化错误码取值 */
export type RetikzStandardErrorCode = ValueOf<typeof RetikzStandardErrorCode>;

/** Standard 包错误的构造参数 */
export type RetikzStandardErrorOptions = RetikzErrorOptions<RetikzStandardErrorCode>;

/** Standard 包在 authoring、几何和 lowering 阶段报告的结构化错误 */
export class RetikzStandardError extends RetikzError<RetikzStandardErrorCode> {
  /** 创建 Standard 包结构化错误 */
  constructor(options: RetikzStandardErrorOptions) {
    super(options);
  }
}
