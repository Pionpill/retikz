import { point } from '@retikz/math';
import type { Position, Vector2 } from '@retikz/math';

import type { PathCommand } from './path';
import { commandArcStart, commandEndpoint, commandEndTangent, commandStartTangent } from './path-command';

/** 箭头参考点的场景坐标与沿宿主路径向外的旋转角 */
export type PathArrowPlacement = {
  /** 箭头局部参考点对齐的路径端点 */
  vertex: Position;
  /** 相对正 x 轴的旋转角（弧度） */
  angle: number;
};

/**
 * 计算路径起点或终点处箭头的位置及朝外旋转角（弧度）
 * @description 闭合命令会指向当前子路径起点，以确定终点处的切线方向
 * @param commands 路径绘制命令序列
 * @param end 需要计算箭头的端点（`'start'` 或 `'end'`）
 * @returns 箭头对齐点与朝外旋转角；无有效可绘制路径段时返回 `null`
 */
export const getPathArrowPlacement = (
  commands: ReadonlyArray<PathCommand>,
  end: 'start' | 'end',
): PathArrowPlacement | null => {
  let cursor: Position | null = null;
  let origin: Position | null = null;
  let lastDirection: Vector2 | null = null;
  let vertex: Position | null = null;
  let direction: Vector2 | null = null;
  for (const command of commands) {
    if (command.kind === 'move') {
      cursor = origin = command.to;
      lastDirection = null;
      continue;
    }
    if (command.kind === 'close' && cursor && origin && point.isEqual(cursor, origin)) {
      if (end === 'end' && lastDirection) direction = lastDirection;
      continue;
    }
    const segment: PathCommand = command.kind === 'close' && origin ? { kind: 'line', to: origin } : command;
    const from: Position | null =
      cursor ?? (segment.kind === 'arc' || segment.kind === 'ellipseArc' ? commandArcStart(segment) : null);
    const to = commandEndpoint(segment);
    if (from && to) {
      origin ??= from;
      if (end === 'start') {
        const tangent = commandStartTangent(segment, from);
        return { vertex: from, angle: tangent ? Math.atan2(tangent[1], tangent[0]) + Math.PI : 0 };
      }
      const tangent = commandEndTangent(segment, from);
      lastDirection = tangent ?? lastDirection;
      vertex = to;
      direction = tangent;
    }
    cursor = to;
  }
  return vertex ? { vertex, angle: direction ? Math.atan2(direction[1], direction[0]) : 0 } : null;
};
