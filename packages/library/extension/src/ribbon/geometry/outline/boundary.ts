import type { IRPosition, PathCommand } from '@retikz/core';

import { segmentsFromCommands } from '../centerline';
import { commandBoundsPoints, reverseCommands } from '../commands';

/**
 * 将上下两条独立边界曲线拼接为闭合的带状轮廓路径
 * @description 校验上下边界均为非零长度的单条开放路径后，沿原方向保留上边界、反转下边界，
 * 并在两端以直线段衔接并闭合轮廓
 * @param input 包含上边界命令 `upper` 与下边界命令 `lower` 的边界输入
 * @returns 包含闭合轮廓命令 `commands` 与控制包络点集 `points` 的结果对象
 * @throws 当任一边界不是有效的非零长度单条开放路径，或包含非法几何坐标时抛出 `RetikzExtensionError`
 */
export const boundaryOutlineCommands = ({
  upper,
  lower,
}: {
  /** 上边界的开放路径命令序列 */
  upper: ReadonlyArray<PathCommand>;
  /** 下边界的开放路径命令序列 */
  lower: ReadonlyArray<PathCommand>;
}): { commands: Array<PathCommand>; points: Array<IRPosition> } => {
  segmentsFromCommands({ commands: upper, source: 'upper boundary' });
  segmentsFromCommands({ commands: lower, source: 'lower boundary' });
  const reversed = reverseCommands(lower);
  const first = reversed[0];
  const commands: Array<PathCommand> = [...upper];
  if (first.kind === 'move') commands.push({ kind: 'line', to: first.to });
  commands.push(...reversed.slice(1), { kind: 'close' });

  return { commands, points: commandBoundsPoints(commands) };
};
