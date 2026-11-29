import type { PathCommand } from '@retikz/core';

/**
 * 收集一段 path commands 的「控制点」松包围点集（renderer 无关纯函数）
 * @description 曲线取控制点、弧取半径外接角点：move/line → `to`；quad → `control` + `to`；cubic → `control1` +
 *   `control2` + `to`；arc → `center ± radius` 两角点；ellipseArc → `center ± (radiusX, radiusY)` 两角点；close 无点。
 *   控制点凸包必含曲线，故其并集 bbox 是真包围盒的松上界，供 hydration 聚合几何使用；gradient 映射改用
 *   `pathBounds()` 的精确几何口径
 */
export const pathControlPoints = (commands: ReadonlyArray<PathCommand>): Array<[number, number]> => {
  const points: Array<[number, number]> = [];

  for (const command of commands) {
    switch (command.kind) {
      case 'move':
      case 'line':
        points.push(command.to);
        break;
      case 'quad':
        points.push(command.control, command.to);
        break;
      case 'cubic':
        points.push(command.control1, command.control2, command.to);
        break;
      case 'arc':
        points.push(
          [command.center[0] - command.radius, command.center[1] - command.radius],
          [command.center[0] + command.radius, command.center[1] + command.radius],
        );
        break;
      case 'ellipseArc': {
        const rotation = ((command.rotation ?? 0) * Math.PI) / 180;
        const halfWidth = Math.hypot(command.radiusX * Math.cos(rotation), command.radiusY * Math.sin(rotation));
        const halfHeight = Math.hypot(command.radiusX * Math.sin(rotation), command.radiusY * Math.cos(rotation));
        points.push(
          [command.center[0] - halfWidth, command.center[1] - halfHeight],
          [command.center[0] + halfWidth, command.center[1] + halfHeight],
        );
        break;
      }
      case 'close':
        break;
    }
  }

  return points;
};
