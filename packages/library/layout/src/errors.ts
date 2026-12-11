import type { RetikzErrorOptions, ValueOf } from '@retikz/foundation';
import { RetikzError } from '@retikz/foundation';

/** 布局包用于区分错误类别的结构化错误码 */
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

/** 布局包结构化错误码取值 */
export type RetikzLayoutErrorCode = ValueOf<typeof RetikzLayoutErrorCode>;

/** 构造 `RetikzLayoutError` 时传入的错误配置选项 */
export type RetikzLayoutErrorOptions = RetikzErrorOptions<RetikzLayoutErrorCode>;

/** 布局包在声明校验、几何求解与编译阶段抛出的结构化错误 */
export class RetikzLayoutError extends RetikzError<RetikzLayoutErrorCode> {
  /**
   * 创建布局包结构化错误实例
   *
   * @param options 包含错误码、错误描述与可选上下文详情的配置项
   */
  constructor(options: RetikzLayoutErrorOptions) {
    super(options);
  }
}
