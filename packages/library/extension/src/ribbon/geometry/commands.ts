import { commandEndpoint, calculatePathBounds } from '@retikz/core';
import type { IRPosition, PathCommand } from '@retikz/core';
import { isFinitePoint } from '@retikz/math';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../../errors';

/**
 * 提取路径命令序列的控制包络点集，用于计算包含所有曲线极值的安全包围盒
 * @description 除各段终点外，还会纳入贝塞尔控制点以及圆弧、椭圆弧的轴对齐外接框角点，并校验圆弧参数与坐标的有限性
 * @param commands 待提取包围点集的路径命令序列
 * @returns 可覆盖整条路径几何范围的二维坐标点数组
 * @throws 当圆弧或椭圆弧存在非有限角度、非正半径，或任意提取出的坐标为非有限值时抛出 `RetikzExtensionError`
 */
export const commandBoundsPoints = (commands: ReadonlyArray<PathCommand>): Array<IRPosition> => {
  const points: Array<IRPosition> = [];

  for (const command of commands) {
    if ('to' in command) points.push(command.to);
    if (command.kind === 'quad') points.push(command.control);
    if (command.kind === 'cubic') points.push(command.control1, command.control2);
    if (command.kind === 'arc' || command.kind === 'ellipseArc') {
      const x = command.kind === 'arc' ? command.radius : command.radiusX;
      const y = command.kind === 'arc' ? command.radius : command.radiusY;
      if (!Number.isFinite(command.startAngle) || !Number.isFinite(command.endAngle) || x <= 0 || y <= 0)
        throw new RetikzExtensionError({
          code: RetikzExtensionErrorCode.GeometryInvalid,
          message: 'Ribbon arc geometry is invalid.',
          details: {},
        });

      if (command.kind === 'ellipseArc' && command.rotation) {
        const bounds = calculatePathBounds([command]);
        if (bounds) points.push([bounds.x, bounds.y], [bounds.x + bounds.width, bounds.y + bounds.height]);
        continue;
      }
      points.push([command.center[0] - x, command.center[1] - y], [command.center[0] + x, command.center[1] + y]);
    }
  }

  if (points.some(point => !isFinitePoint(point)))
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.GeometryInvalid,
      message: 'Ribbon geometry contains non-finite coordinates.',
      details: {},
    });

  return points;
};

/**
 * 将单条开放路径命令链按几何方向完全反转，保持原有曲线阶数与形状不变
 * @description 反转后会以原路径终点作为新的 `move` 起点，对三次贝塞尔曲线互换两个控制点，对圆弧与椭圆弧互换起止角度
 * @param commands 待反转的开放路径命令序列
 * @returns 方向反转后的路径命令序列；输入为空时返回空数组
 * @throws 当路径未以 `move` 开头或包含 `close` 闭合命令时抛出 `RetikzExtensionError`
 */
export const reverseCommands = (commands: ReadonlyArray<PathCommand>): Array<PathCommand> => {
  let cursor: IRPosition | undefined;
  const reversed: Array<PathCommand> = [];

  for (const command of commands) {
    if (command.kind === 'move') {
      cursor = command.to;
      continue;
    }

    if (cursor === undefined || command.kind === 'close')
      throw new RetikzExtensionError({
        code: RetikzExtensionErrorCode.GeometryInvalid,
        message: 'Ribbon requires a single open path.',
        details: {},
      });

    if (command.kind === 'line') reversed.push({ kind: 'line', to: cursor });
    else if (command.kind === 'quad') reversed.push({ ...command, to: cursor });
    else if (command.kind === 'cubic')
      reversed.push({ kind: 'cubic', control1: command.control2, control2: command.control1, to: cursor });
    else reversed.push({ ...command, startAngle: command.endAngle, endAngle: command.startAngle });

    cursor = commandEndpoint(command) ?? undefined;
  }

  return cursor === undefined ? [] : [{ kind: 'move', to: cursor }, ...reversed.reverse()];
};
