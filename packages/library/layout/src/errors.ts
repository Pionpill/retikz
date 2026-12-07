import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** Layout 包结构化错误码 */
export const RetikzLayoutErrorCode = {
  /** 作者输入或嵌套结构不满足布局声明约束 */
  AuthoringInvalid: 'LAYOUT_AUTHORING_INVALID',
  /** 尺寸、间距、权重或矩形等几何数值无效 */
  GeometryInvalid: 'LAYOUT_GEOMETRY_INVALID',
  /** 布局项放置越界或发生不允许的重叠冲突 */
  PlacementInvalid: 'LAYOUT_PLACEMENT_INVALID',
  /** 编译管线内部不变量被破坏 */
  PipelineInvariant: 'LAYOUT_PIPELINE_INVARIANT',
  /** 布局求解器内部不变量被破坏 */
  SolverInvariant: 'LAYOUT_SOLVER_INVARIANT',
} as const;

/** Layout 包结构化错误码取值 */
export type RetikzLayoutErrorCode = ValueOf<typeof RetikzLayoutErrorCode>;

/** Layout 包错误的构造参数 */
export type RetikzLayoutErrorOptions = RetikzErrorOptions<RetikzLayoutErrorCode>;

/** Layout 包在 authoring、求解和 lowering 阶段报告的结构化错误 */
export class RetikzLayoutError extends RetikzError<RetikzLayoutErrorCode> {
  /** 创建 Layout 包结构化错误 */
  constructor(options: RetikzLayoutErrorOptions) {
    super(options);
  }
}
