import type { ContourCommand } from '../algorithms';
import type { Position } from './point';

/**
 * 根据两个对角点生成顺时针方向的矩形轮廓命令序列
 * @description `from` 与 `to` 不限顺序，内部自动归一化为左上角和右下角。未指定圆角或 `cornerRadius <= 0` 时输出直角矩形；指定圆角时自动将半径夹紧至 `min(width, height) / 2`，并用四段 90° 圆弧连接四条边（屏幕坐标系下 `0°` 指向 `+x`、`90°` 指向 `+y`）
 * @param from 第一个对角点
 * @param to 第二个对角点
 * @param cornerRadius 可选圆角半径；省略或不大于 0 时生成直角矩形
 * @returns 闭合的顺时针 `ContourCommand` 序列
 */
export const rectOutline = (from: Position, to: Position, cornerRadius?: number): Array<ContourCommand> => {
  const x0 = Math.min(from[0], to[0]);
  const x1 = Math.max(from[0], to[0]);
  const y0 = Math.min(from[1], to[1]);
  const y1 = Math.max(from[1], to[1]);
  const r = cornerRadius === undefined ? 0 : Math.min(cornerRadius, (x1 - x0) / 2, (y1 - y0) / 2);

  if (r <= 0) {
    return [
      { kind: 'move', to: [x0, y0] },
      { kind: 'line', to: [x1, y0] },
      { kind: 'line', to: [x1, y1] },
      { kind: 'line', to: [x0, y1] },
      { kind: 'close' },
    ];
  }

  return [
    { kind: 'move', to: [x0 + r, y0] },
    { kind: 'line', to: [x1 - r, y0] },
    { kind: 'arc', center: [x1 - r, y0 + r], radius: r, startAngle: 270, endAngle: 360 },
    { kind: 'line', to: [x1, y1 - r] },
    { kind: 'arc', center: [x1 - r, y1 - r], radius: r, startAngle: 0, endAngle: 90 },
    { kind: 'line', to: [x0 + r, y1] },
    { kind: 'arc', center: [x0 + r, y1 - r], radius: r, startAngle: 90, endAngle: 180 },
    { kind: 'line', to: [x0, y0 + r] },
    { kind: 'arc', center: [x0 + r, y0 + r], radius: r, startAngle: 180, endAngle: 270 },
    { kind: 'close' },
  ];
};
