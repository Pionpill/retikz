import type { CompositeBoundChild, CompositeCompileContext, CompositeEvaluationResult, IRChild } from '@retikz/core';
import { requiredLayoutProbe } from '@retikz/layout';

/** 按当前评估模式转发子图求值，尺寸查询时不物化输出子图 */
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
