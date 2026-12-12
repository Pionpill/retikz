import type { IRStep } from '@retikz/core';

/**
 * 将有序屏幕坐标点序列转为 `move` 与 `line` 路径步骤，按需追加 `cycle` 闭合
 * @param points 有序屏幕坐标点列表
 * @param closed 为 `true` 时在末尾追加闭合步骤
 * @returns 路径步骤列表；顶点数少于 2 时返回 `null`
 */
export const pointsToSteps = (points: ReadonlyArray<[number, number]>, closed: boolean): Array<IRStep> | null => {
  if (points.length < 2) return null;

  const steps: Array<IRStep> = [
    { type: 'step', kind: 'move', to: points[0] },
    ...points.slice(1).map((point): IRStep => ({ type: 'step', kind: 'line', to: point })),
  ];
  if (closed) steps.push({ type: 'step', kind: 'cycle' });

  return steps;
};
