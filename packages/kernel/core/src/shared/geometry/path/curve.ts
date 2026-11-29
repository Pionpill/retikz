import type { CurveSegment, Position } from '@retikz/math';

import type { PathCommand } from '../../../contract';

type CurvedCommand = Exclude<PathCommand, { kind: 'move' | 'line' | 'close' }>;

/** 将 Scene 曲线命令转换为可求极值和弧长度量的 Math 曲线段 */
export const toPathCurveSegment = (command: CurvedCommand, from: Position): CurveSegment => {
  if (command.kind === 'quad') {
    return { kind: 'quadraticBezier', from, control: command.control, to: command.to };
  }

  if (command.kind === 'cubic') {
    return { kind: 'cubicBezier', from, control1: command.control1, control2: command.control2, to: command.to };
  }

  if (command.kind === 'arc') {
    return {
      kind: 'arc',
      center: command.center,
      radius: command.radius,
      startAngleDeg: command.startAngle,
      endAngleDeg: command.endAngle,
      counterClockwise: command.counterClockwise,
    };
  }

  return {
    kind: 'ellipseArc',
    center: command.center,
    radiusX: command.radiusX,
    radiusY: command.radiusY,
    rotationDeg: command.rotation,
    startAngleDeg: command.startAngle,
    endAngleDeg: command.endAngle,
    counterClockwise: command.counterClockwise,
  };
};
