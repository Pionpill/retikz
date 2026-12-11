import type { IRClip, IRPath } from '@retikz/core';
import { rectOutline } from '@retikz/math';

/** 构造圆角矩形边界 Path（供背景、边框等盒子外框共用） */
export const roundedRectPath = (
  width: number,
  height: number,
  cornerRadius: number,
  appearance: Omit<IRPath, 'type' | 'children'>,
): IRPath => ({
  ...appearance,
  type: 'path',
  children: [
    {
      type: 'step',
      kind: 'rectangle',
      from: [0, 0],
      to: [width, height],
      ...(cornerRadius === 0 ? {} : { cornerRadius }),
    },
  ],
});

/** 构造与圆角矩形边界一致的路径裁剪 */
export const roundedRectClip = (width: number, height: number, cornerRadius: number): IRClip => ({
  kind: 'path',
  params: {
    commands: rectOutline([0, 0], [width, height], cornerRadius),
  },
});
