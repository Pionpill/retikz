import { DEFAULT_EPSILON } from '@retikz/math';

import type { IRPosition, IRTarget } from '../../../schemas';
import { FoldStepVia } from '../../../schemas';
import type { PathTargetContext } from '../types';

/** 使用 toward 计算 resolving phase 绑定的 target 裁剪点 */
export const clipTarget = (
  target: IRTarget,
  toward: IRPosition,
  context: Readonly<PathTargetContext>,
): IRPosition | null => context.targetView.clipTarget(target, toward, context.scopeChain);

/** 根据 fold step 的方向计算正交折角点 */
export const foldCornersOf = (
  prev: IRPosition,
  curr: IRPosition,
  via: FoldStepVia,
  fraction = 0.5,
): Array<IRPosition> => {
  if (via === FoldStepVia.HorizontalThenVertical) return [[curr[0], prev[1]]];
  if (via === FoldStepVia.VerticalThenHorizontal) return [[prev[0], curr[1]]];
  if (via === FoldStepVia.HorizontalVerticalHorizontal) {
    const x = prev[0] + (curr[0] - prev[0]) * fraction;
    return [
      [x, prev[1]],
      [x, curr[1]],
    ];
  }

  const y = prev[1] + (curr[1] - prev[1]) * fraction;

  return [
    [prev[0], y],
    [curr[0], y],
  ];
};

/** 判断两个已解析坐标是否在默认几何容差内重合 */
export const isSamePoint = (a: IRPosition | null, b: IRPosition | null): boolean =>
  !!a && !!b && Math.abs(a[0] - b[0]) <= DEFAULT_EPSILON && Math.abs(a[1] - b[1]) <= DEFAULT_EPSILON;
