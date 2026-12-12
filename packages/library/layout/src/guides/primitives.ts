import type { IRPath, IRStep, IRPatternPaint } from '@retikz/core';

import type { LayoutRect } from '../_layout';

/** 生成闭合矩形轮廓所需的移动与矩形路径步骤 */
const rectangleSteps = ({ x, y, width, height }: LayoutRect): Array<IRStep> => [
  { type: 'step', kind: 'move', to: [x, y] },
  { type: 'step', kind: 'rectangle', from: [x, y], to: [x + width, y + height] },
];

/**
 * 根据局部矩形生成虚线边框辅助路径，指定斜纹角度时额外叠加斜线图案填充
 * @param rect 辅助框在容器局部坐标系中的矩形范围
 * @param color 边框及斜纹填充的颜色
 * @param rotation 可选的斜线图案旋转角度（单位为度），省略时不填充斜纹
 * @returns 描述辅助边框的路径 IR 节点
 */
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

/**
 * 构造外框减去内框交集区域后的环形斜纹辅助路径，用于标注内边距或外边距而不遮挡内部区域
 * @param outer 外层矩形边界
 * @param inner 内层镂空参考矩形，与 `outer` 的交集部分按奇偶填充规则挖空
 * @param color 边框及斜纹填充的颜色
 * @param rotation 斜线填充图案的旋转角度（单位为度）
 * @returns 包含环形辅助路径的单元素数组；当外框面积非正或与内框完全重合时返回空数组
 */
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

/**
 * 在指定局部坐标处生成十字准星辅助路径，与矩形锚点标记区隔以便同点重合时仍可辨识
 * @description 以传入的 `{ x, y }` 为中心、臂长为 `4`，使用指定颜色 `color` 绘制水平与垂直两条交叉线段
 * @returns 表示十字准星的路径 IR 节点
 */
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
