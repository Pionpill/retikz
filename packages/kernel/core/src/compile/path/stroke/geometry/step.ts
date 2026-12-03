import { isFinitePoint } from '@retikz/math';

import { RetikzCoreError, RetikzCoreErrorCode } from '../../../../error';
import type { CanonicalPathStep } from '../../../../resolve';
import type { IRPosition, IRTarget } from '../../../../schemas';
import type { StrokeLoweringContext } from '../types';
import { isStrokeTargetStep } from './helpers';

/** 根据当前游标基线求值相对目标，并更新后续步骤使用的基线 */
export const evaluateStrokeStep = (
  step: CanonicalPathStep,
  originalStep: CanonicalPathStep,
  index: number,
  context: Pick<StrokeLoweringContext, 'cursor' | 'targetView' | 'scopeChain'>,
): CanonicalPathStep => {
  const { cursor, targetView, scopeChain } = context;
  if (cursor.relativeBaseline === null) return step;
  if (isStrokeTargetStep(step) && 'to' in originalStep) {
    const originalTo = originalStep.to;
    if (!Array.isArray(originalTo) && ('relative' in originalTo || 'relativeAccumulate' in originalTo)) {
      const offset = 'relative' in originalTo ? originalTo.relative : originalTo.relativeAccumulate;
      const resolved: IRPosition = [cursor.relativeBaseline[0] + offset[0], cursor.relativeBaseline[1] + offset[1]];
      if (!isFinitePoint(resolved)) {
        throw new RetikzCoreError(RetikzCoreErrorCode.Compile, 'Relative target produced a non-finite endpoint.');
      }

      const resolvedStep = { ...step, to: resolved };
      cursor.setTargetAt(index, resolvedStep, resolved);
      step = resolvedStep;
      if ('relativeAccumulate' in originalTo) {
        cursor.relativeBaseline = resolved;
      }
    } else if (step.kind !== 'axis-line') {
      const absoluteAnchor = cursor.anchorAt(index);
      if (absoluteAnchor) cursor.relativeBaseline = absoluteAnchor;
    }
  }

  if (step.kind === 'smooth' && originalStep.kind === 'smooth') {
    let smoothBaseline: IRPosition = cursor.relativeBaseline;
    const points: Array<IRTarget> = [];

    for (const originalPoint of originalStep.points) {
      if (!Array.isArray(originalPoint) && 'relative' in originalPoint) {
        const resolved: IRPosition = [
          smoothBaseline[0] + originalPoint.relative[0],
          smoothBaseline[1] + originalPoint.relative[1],
        ];
        if (!isFinitePoint(resolved))
          throw new RetikzCoreError(
            RetikzCoreErrorCode.Compile,
            'Smooth relative target produced a non-finite endpoint.',
          );

        points.push(resolved);
        continue;
      }

      if (!Array.isArray(originalPoint) && 'relativeAccumulate' in originalPoint) {
        const resolved: IRPosition = [
          smoothBaseline[0] + originalPoint.relativeAccumulate[0],
          smoothBaseline[1] + originalPoint.relativeAccumulate[1],
        ];
        if (!isFinitePoint(resolved)) {
          throw new RetikzCoreError(
            RetikzCoreErrorCode.Compile,
            'Smooth relativeAccumulate target produced a non-finite endpoint.',
          );
        }

        points.push(resolved);
        smoothBaseline = resolved;
        continue;
      }

      const resolved = targetView.pointOfTarget(originalPoint, scopeChain);
      points.push(originalPoint);
      if (resolved) smoothBaseline = resolved;
    }

    step = { ...step, points };
    cursor.relativeBaseline = smoothBaseline;
  }

  return step;
};
