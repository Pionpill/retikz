import type { IRPath, IRStep, IRPatternPaint } from '@retikz/core';

import type { LayoutRect } from '../_layout';

const rectangleSteps = ({ x, y, width, height }: LayoutRect): Array<IRStep> => [
  { type: 'step', kind: 'move', to: [x, y] },
  { type: 'step', kind: 'rectangle', from: [x, y], to: [x + width, y + height] },
];

/** 用局部矩形构造虚线轮廓；固定间隔可叠加斜纹。 */
export const guideFrame = (rect: LayoutRect, color: string, rotation?: number): IRPath => {
  const fill: IRPatternPaint | undefined =
    rotation === undefined ? undefined : { kind: 'pattern', shape: 'lines', color, size: 12, strokeWidth: 1, rotation };
  return {
    type: 'path',
    style: {
      stroke: color,
      strokeWidth: 1,
      dashPattern: [6, 4],
      ...(fill && { fill, opacity: { fill: 0.55 }, fillRule: 'evenodd' }),
    },
    children: rectangleSteps(rect),
  };
};

/** 两个矩形的交集作为填充孔，避免把内边距或外边距画在内容上。 */
export const guideRing = (outer: LayoutRect, inner: LayoutRect, color: string, rotation: number): Array<IRPath> => {
  if (outer.width <= 0 || outer.height <= 0) return [];
  const x = Math.max(outer.x, inner.x),
    y = Math.max(outer.y, inner.y);
  const width = Math.min(outer.x + outer.width, inner.x + inner.width) - x;
  const height = Math.min(outer.y + outer.height, inner.y + inner.height) - y;
  if (width === outer.width && height === outer.height) return [];
  const frame = guideFrame(outer, color, rotation);
  if (width > 0 && height > 0) frame.children.push(...rectangleSteps({ x, y, width, height }));
  return [frame];
};

/** 中心相同的 target 和 anchor 仍可通过两种不同标记辨别 */
export const guideCross = ({ x, y }: { x: number; y: number }, color: string): IRPath => ({
  type: 'path',
  style: { stroke: color, strokeWidth: 1 },
  children: [
    { type: 'step', kind: 'move', to: [x - 4, y] },
    { type: 'step', kind: 'line', to: [x + 4, y] },
    { type: 'step', kind: 'move', to: [x, y - 4] },
    { type: 'step', kind: 'line', to: [x, y + 4] },
  ],
});
