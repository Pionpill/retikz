import type { CompositeBoundChild, CompositeCompileContext, CompositeEvaluationResult, IRChild } from '@retikz/core';
import { requiredLayoutProbe } from '@retikz/layout';

/**
 * 按当前复合组件编译上下文的评估阶段处理展开后的单个子节点
 * @description 在尺寸贡献查询阶段（`contribution`）仅测量子节点沿目标轴的尺寸贡献；在正式布局阶段则完整求解子节点布局并回放其渲染结果
 * @param context 当前复合组件编译上下文
 * @param child 展开后的子节点或已绑定槽位传递的子节点
 * @returns 对应评估阶段的尺寸贡献或布局回放结果
 */
export const evaluateBlockChild = (
  context: CompositeCompileContext,
  child: IRChild | CompositeBoundChild,
): CompositeEvaluationResult => {
  if (context.evaluation.kind === 'contribution') {
    const probe = context.measureChild(child, context.proposal, context.evaluation.axis);
    if (probe.kind === 'failed') return context.raise(probe.failure);

    return { kind: 'contribution', contribution: probe.result };
  }

  const result = requiredLayoutProbe(context, child, context.proposal);
  return { allocationBounds: result.allocationBounds, children: [context.replay(result)] };
};
