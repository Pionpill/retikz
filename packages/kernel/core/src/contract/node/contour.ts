import type { ContourCommand, Position } from '@retikz/math';

import type { PathCommand, PathPrimitive } from '../scene';
import type { CompiledShapeStyle } from './shape';

/**
 * 将共享轮廓命令转换为 Scene 路径命令，并对坐标执行精度取整
 * @description 若 `close` 前紧跟一条回到起点坐标的冗余 `line`，会自动省略该冗余线段
 * @param commands 轮廓命令序列
 * @param round 精度取整函数
 * @returns 转换后的 `PathCommand` 序列
 */
export const contourToPathCommands = (
  commands: Array<ContourCommand>,
  round: (value: number) => number,
): Array<PathCommand> => {
  const roundPoint = (point: Position): [number, number] => [round(point[0]), round(point[1])];
  const output: Array<PathCommand> = [];
  let moveTo: [number, number] | undefined;
  commands.forEach((command, index) => {
    switch (command.kind) {
      case 'move': {
        moveTo = roundPoint(command.to);
        output.push({ kind: 'move', to: moveTo });
        break;
      }
      case 'line': {
        const to = roundPoint(command.to);
        const nextIsClose = index + 1 < commands.length && commands[index + 1]?.kind === 'close';
        if (nextIsClose && moveTo !== undefined && to[0] === moveTo[0] && to[1] === moveTo[1]) break;
        output.push({ kind: 'line', to });
        break;
      }
      case 'arc':
        output.push({
          kind: 'arc',
          center: roundPoint(command.center),
          radius: round(command.radius),
          startAngle: command.startAngle,
          endAngle: command.endAngle,
          ...(command.counterClockwise === undefined ? {} : { counterClockwise: command.counterClockwise }),
        });
        break;
      case 'close':
        output.push({ kind: 'close' });
        break;
    }
  });

  return output;
};

type PathPrimitiveStyle = Pick<
  PathPrimitive,
  | 'fill'
  | 'fillRule'
  | 'fillOpacity'
  | 'stroke'
  | 'strokeOpacity'
  | 'strokeWidth'
  | 'dashPattern'
  | 'dashOffset'
  | 'lineCap'
  | 'lineJoin'
  | 'opacity'
  | 'shadow'
  | 'blendMode'
>;

/**
 * 将节点形状样式转换为路径图元样式，忽略仅属于矩形盒的 `cornerRadius`
 * @param style 编译后的节点形状样式
 * @param options 可选覆盖项（如显式指定 `fill`）
 * @returns 可直接展开到 `PathPrimitive` 的样式字段
 */
export const buildPathPrimitiveStyle = (
  style: CompiledShapeStyle,
  options?: Readonly<{ fill?: PathPrimitive['fill'] }>,
): PathPrimitiveStyle => {
  const { fill, stroke, strokeWidth, cornerRadius: _cornerRadius, ...passthroughStyle } = style;
  void _cornerRadius;

  return {
    ...passthroughStyle,
    fill: options?.fill ?? fill ?? 'transparent',
    stroke: stroke ?? 'currentColor',
    strokeWidth: strokeWidth ?? 1,
  };
};

/**
 * 将路径命令与节点形状样式组合为完整的 `PathPrimitive`
 * @param commands 已转换并取整的路径命令序列
 * @param style 编译后的节点形状样式
 * @returns 路径场景图元
 */
export const contourToPathPrimitive = (commands: Array<PathCommand>, style: CompiledShapeStyle): PathPrimitive => ({
  type: 'path',
  commands,
  ...buildPathPrimitiveStyle(style),
});
