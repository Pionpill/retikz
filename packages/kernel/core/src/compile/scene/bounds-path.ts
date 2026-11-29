import type { BoundsRect } from '@retikz/math';
import { DEG_TO_RAD, boundsToRect } from '@retikz/math';

import type { PathCommand } from '../../contract';

/** 计算旋转椭圆的轴对齐边界 */
export const calculateEllipseBounds = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rotationDegrees = 0,
): BoundsRect => {
  const theta = rotationDegrees * DEG_TO_RAD;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const halfWidth = Math.sqrt((rx * cos) ** 2 + (ry * sin) ** 2);
  const halfHeight = Math.sqrt((rx * sin) ** 2 + (ry * cos) ** 2);

  return {
    x: cx - halfWidth,
    y: cy - halfHeight,
    width: halfWidth * 2,
    height: halfHeight * 2,
  };
};

/** 单次遍历汇总命令的保守边界，曲线仍使用控制点包络，不物化中间点集 */
export const calculatePathBounds = (commands: ReadonlyArray<PathCommand>): BoundsRect | undefined => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let pointCount = 0;

  /** 保持boundsOf的比较顺序、负零与非有限数语义，仅将点提取和扫描融合 */
  const includePoint = (x: number, y: number): void => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    pointCount++;
  };

  for (const command of commands) {
    switch (command.kind) {
      case 'move':
      case 'line':
        includePoint(command.to[0], command.to[1]);
        break;
      case 'quad':
        includePoint(command.control[0], command.control[1]);
        includePoint(command.to[0], command.to[1]);
        break;
      case 'cubic':
        includePoint(command.control1[0], command.control1[1]);
        includePoint(command.control2[0], command.control2[1]);
        includePoint(command.to[0], command.to[1]);
        break;
      case 'arc':
        includePoint(command.center[0] - command.radius, command.center[1] - command.radius);
        includePoint(command.center[0] + command.radius, command.center[1] + command.radius);
        break;
      case 'ellipseArc': {
        const rect = calculateEllipseBounds(
          command.center[0],
          command.center[1],
          command.radiusX,
          command.radiusY,
          command.rotation,
        );
        includePoint(rect.x, rect.y);
        includePoint(rect.x + rect.width, rect.y + rect.height);
        break;
      }
      case 'close':
        break;
    }
  }

  return pointCount === 0 ? undefined : boundsToRect({ minX, minY, maxX, maxY });
};
