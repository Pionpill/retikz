import type { IRPath } from '@retikz/core';
import { pickDefined } from '@retikz/foundation';

import { SHAPE_PATH_KEYS } from './schema';
import type { RequiredShapeAngles, ShapeAngles, ShapeBox, ShapePathProperties } from './schema';

/**
 * 将按轮廓顺序排列的顶点串联为闭合的 Core Path
 * @description 会从透传的路径属性中移除 `rotate`，因为顶点坐标已包含方向角，避免路径层再次施加旋转变换
 * @param source 几何图形的公共路径属性来源
 * @param vertices 按连接顺序排列的顶点坐标列表，需至少包含一个顶点
 * @returns 由 `move`、若干 `line` 与 `cycle` 步骤组成的闭合 `IRPath`
 */
export const shapeVertexPath = (source: ShapePathProperties, vertices: Array<[number, number]>): IRPath => {
  const { rotate, ...properties } = pickDefined(source, SHAPE_PATH_KEYS);
  void rotate;

  return {
    ...properties,
    type: 'path',
    children: [
      { type: 'step', kind: 'move', to: vertices[0] },
      ...vertices.slice(1).map(to => ({ type: 'step' as const, kind: 'line' as const, to })),
      { type: 'step', kind: 'cycle' },
    ],
  };
};

/**
 * 将起始角、终止角与有符号扫角中的两项展开为起止角对
 * @description 保留扫角的正负方向：已知 `startAngle` 与 `sweepAngle` 时推导出 `endAngle`，已知 `endAngle` 与 `sweepAngle` 时反推出 `startAngle`
 * @param source 恰好包含两个角度字段的图形输入
 * @returns 展开后的起始角与终止角（度）
 */
export function shapeAngles(source: RequiredShapeAngles): { startAngle: number; endAngle: number };
/**
 * 尝试将可选角度字段展开为起止角对
 * @description 当角度字段不足两项时返回 `undefined`，供圆形和椭圆等图形区分完整轮廓与局部弧段
 * @param source 包含可选角度字段的图形输入
 * @returns 展开后的起始角与终止角（度）；未构成有效角度对时返回 `undefined`
 */
export function shapeAngles(source: ShapeAngles): { startAngle: number; endAngle: number } | undefined;
export function shapeAngles(source: ShapeAngles): { startAngle: number; endAngle: number } | undefined {
  if (source.startAngle !== undefined && source.endAngle !== undefined)
    return { startAngle: source.startAngle, endAngle: source.endAngle };
  if (source.startAngle !== undefined && source.sweepAngle !== undefined)
    return { startAngle: source.startAngle, endAngle: source.startAngle + source.sweepAngle };
  if (source.endAngle !== undefined && source.sweepAngle !== undefined)
    return { startAngle: source.endAngle - source.sweepAngle, endAngle: source.endAngle };

  return undefined;
}

/**
 * 计算经内缩或外扩调整后的轴对齐边界盒中心与尺寸
 * @description 优先使用 `box`，未提供时由 `corner1` 与 `corner2` 推导外接矩形；`outset` 使宽高各增加两倍调整量，`inset` 使宽高各减少两倍调整量
 * @param input 边界盒或对角点坐标，以及可选的 `inset` 或 `outset` 调整量
 * @returns 调整后的中心坐标与有效宽度、高度
 */
export const shapeBoxGeometry = (input: {
  box?: ShapeBox;
  corner1?: [number, number];
  corner2?: [number, number];
  inset?: number;
  outset?: number;
}): { center: [number, number]; width: number; height: number } => {
  const { box, corner1 = [0, 0], corner2 = [0, 0], outset, inset } = input;
  const origin = box ? [box.x, box.y] : [Math.min(corner1[0], corner2[0]), Math.min(corner1[1], corner2[1])];
  const width = box?.width ?? Math.abs(corner2[0] - corner1[0]);
  const height = box?.height ?? Math.abs(corner2[1] - corner1[1]);
  const delta = outset ?? -(inset ?? 0);

  return {
    center: [origin[0] + width / 2, origin[1] + height / 2],
    width: width + delta * 2,
    height: height + delta * 2,
  };
};
