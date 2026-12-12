import type { IRClip, IRPath } from '@retikz/core';
import { rectOutline } from '@retikz/math';

/**
 * 构造以 `[0, 0]` 到 `[width, height]` 为边界的圆角矩形路径节点，供容器背景或边框绘制复用
 * @param width 矩形宽度
 * @param height 矩形高度
 * @param cornerRadius 四角圆角半径；为 `0` 时省略圆角字段生成直角矩形
 * @param appearance 透传给路径节点的样式、布局或其他非子步骤属性
 * @returns 可直接加入场景树的圆角矩形 `IRPath` 节点
 */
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

/**
 * 构造与 `[0, 0]` 到 `[width, height]` 圆角矩形外框一致的路径裁剪配置
 * @param width 裁剪矩形宽度
 * @param height 裁剪矩形高度
 * @param cornerRadius 四角圆角半径
 * @returns 可供内容容器裁剪溢出图形的 `IRClip` 配置
 */
export const roundedRectClip = (width: number, height: number, cornerRadius: number): IRClip => ({
  kind: 'path',
  params: {
    commands: rectOutline([0, 0], [width, height], cornerRadius),
  },
});
