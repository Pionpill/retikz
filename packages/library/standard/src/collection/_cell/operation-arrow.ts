import type { IRPath } from '@retikz/core';
import type { input } from 'zod';

import { OperationArrowSchema } from './schema';

/**
 * 根据操作箭头外观配置与折线顶点序列生成带末端箭头的路径 IR
 * @description 未显式指定的描边颜色、描边宽度与填充会回退到 `OperationArrowSchema` 中定义的默认值（`'currentColor'`、`1`、`'none'`）
 * @param config 操作箭头的布尔开关或自定义外观配置
 * @param points 按顺序排列的折线路径顶点，首点生成移动步骤，其余顶点依次生成直线步骤
 * @returns 带末端箭头配置的 `IRPath`
 */
export const createOperationArrow = (
  config: input<typeof OperationArrowSchema>,
  points: Array<[number, number]>,
): IRPath => {
  const options = typeof config === 'object' ? config : {};
  const styleSchema = OperationArrowSchema.unwrap().options[1].shape.style.unwrap().shape;
  return {
    type: 'path',
    style: {
      ...options.style,
      stroke: options.style?.stroke ?? styleSchema.stroke.parse(undefined),
      strokeWidth: options.style?.strokeWidth ?? styleSchema.strokeWidth.parse(undefined),
      fill: options.style?.fill ?? styleSchema.fill.parse(undefined),
    },
    arrow: { end: { ...options.arrowDetail } },
    children: points.map((point, index) => ({ type: 'step', kind: index === 0 ? 'move' : 'line', to: point })),
  };
};

/**
 * 返回线性排列方向在画布坐标系（右为正 X、下为正 Y）下对应的单位方向向量
 * @param direction 线性排列方向
 * @returns 长度为 `1` 的二维方向向量 `[dx, dy]`
 */
export const linearDirectionVector = (direction: 'up' | 'down' | 'left' | 'right'): [number, number] => {
  switch (direction) {
    case 'up':
      return [0, -1];
    case 'down':
      return [0, 1];
    case 'left':
      return [-1, 0];
    case 'right':
      return [1, 0];
  }
};
