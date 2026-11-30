import type { Position, Vector2 } from '@retikz/math';
import {
  alignAngleSweep,
  DEG_TO_RAD,
  localToWorld,
  pointAtArcAngle,
  pointAtEllipseArcAngle,
  vector2,
} from '@retikz/math';

import type { ArcPathCommand, EllipseArcPathCommand, PathCommand } from './path';

type ArcCommand = ArcPathCommand | EllipseArcPathCommand;

const directionBetween = (from: Position, to: Position): Vector2 | null =>
  vector2.normalizeOrNull(vector2.sub(to, from), Number.EPSILON);

/** renderer 统一使用的有向弧扫描区间 */
type CommandArcSweep = {
  /** 对齐后的起始角 */
  start: number;
  /** 沿指定方向对齐后的结束角 */
  end: number;
  /** 屏幕坐标中的扫描方向：1 为顺时针，-1 为逆时针 */
  direction: 1 | -1;
};

/** 按 PathCommand 的显式方向或角度顺序解析实际有向 sweep */
export const commandArcSweep = (command: ArcCommand): CommandArcSweep => {
  const counterClockwise = command.counterClockwise ?? command.endAngle < command.startAngle;
  const aligned = alignAngleSweep(command.startAngle, command.endAngle, counterClockwise);
  return { ...aligned, direction: counterClockwise ? -1 : 1 };
};

/** 在给定参数角（度）求弧上的场景坐标，椭圆弧按命令旋转 */
export const commandArcPointAt = (command: ArcCommand, angleDeg: number): Position => {
  if (command.kind === 'arc') return pointAtArcAngle(command.center, command.radius, angleDeg);
  const { center, radiusX, radiusY, rotation } = command;
  if (!rotation) return pointAtEllipseArcAngle({ center, radiusX, radiusY, angleDeg });
  const local = pointAtEllipseArcAngle({ center: [0, 0], radiusX, radiusY, angleDeg });
  return localToWorld({ x: center[0], y: center[1], rotate: rotation * DEG_TO_RAD }, local);
};

/** 计算弧命令的几何起点 */
export const commandArcStart = (command: ArcCommand): Position => commandArcPointAt(command, command.startAngle);

/**
 * 取一个 PathCommand 的末端 endpoint（与 core 同口径）
 * @description move/line/quad/cubic → `to`；arc/ellipseArc → 极坐标末点（绕 center 按 endAngle）；close 无端点 → null。
 *   drawScene 末端箭头定位、animate pathDraw 弧长揭示等共用，避免多处口径漂移
 */
export const commandEndpoint = (cmd: PathCommand): Position | null => {
  switch (cmd.kind) {
    case 'move':
    case 'line':
    case 'quad':
    case 'cubic':
      return [cmd.to[0], cmd.to[1]];
    case 'arc':
    case 'ellipseArc':
      return commandArcPointAt(cmd, cmd.endAngle);
    case 'close':
      return null;
  }
};

const arcTangent = (command: ArcCommand, angleDeg: number): Vector2 | null => {
  const angle = angleDeg * DEG_TO_RAD;
  const sweep = commandArcSweep(command);
  if (sweep.start === sweep.end) return null;

  const { direction } = sweep;
  const radiusX = command.kind === 'arc' ? command.radius : command.radiusX;
  const radiusY = command.kind === 'arc' ? command.radius : command.radiusY;
  const tangent: Vector2 = [-radiusX * Math.sin(angle) * direction, radiusY * Math.cos(angle) * direction];
  const rotated =
    command.kind === 'ellipseArc' && command.rotation
      ? localToWorld({ x: 0, y: 0, rotate: command.rotation * DEG_TO_RAD }, tangent)
      : tangent;
  return vector2.normalizeOrNull(rotated, Number.EPSILON);
};

/** 计算命令起点处沿绘制方向的单位切线；无可绘制切线时返回 null */
export const commandStartTangent = (command: PathCommand, from: Position | null): Vector2 | null => {
  switch (command.kind) {
    case 'move':
    case 'close':
      return null;
    case 'line':
      return from ? directionBetween(from, command.to) : null;
    case 'quad':
      return from ? (directionBetween(from, command.control) ?? directionBetween(from, command.to)) : null;
    case 'cubic':
      return from
        ? (directionBetween(from, command.control1) ??
            directionBetween(from, command.control2) ??
            directionBetween(from, command.to))
        : null;
    case 'arc':
    case 'ellipseArc':
      return arcTangent(command, commandArcSweep(command).start);
  }
};

/** 计算命令终点处沿绘制方向的单位切线；无可绘制切线时返回 null */
export const commandEndTangent = (command: PathCommand, from: Position | null): Vector2 | null => {
  switch (command.kind) {
    case 'move':
    case 'close':
      return null;
    case 'line':
      return from ? directionBetween(from, command.to) : null;
    case 'quad':
      return from ? (directionBetween(command.control, command.to) ?? directionBetween(from, command.to)) : null;
    case 'cubic':
      return from
        ? (directionBetween(command.control2, command.to) ??
            directionBetween(command.control1, command.to) ??
            directionBetween(from, command.to))
        : null;
    case 'arc':
    case 'ellipseArc':
      return arcTangent(command, commandArcSweep(command).end);
  }
};
