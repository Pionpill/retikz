import type { BoundsRect, Position } from '@retikz/math';
import { DEG_TO_RAD, boundsToRect, curve } from '@retikz/math';

import type { PathCommand } from '../../contract';
import { commandArcStart, commandEndpoint } from '../../contract';
import { toPathCurveSegment } from '../../shared/geometry';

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

/** 计算路径实际绘制段的局部几何边界，不含描边和箭头；无绘制段时返回 undefined */
export const calculatePathBounds = (commands: ReadonlyArray<PathCommand>): BoundsRect | undefined => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let cursor: Position | undefined;
  let subpathStart: Position | undefined;
  let active = false;
  const include = ([x, y]: Position): void => {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  };
  for (const command of commands) {
    if (command.kind === 'move') {
      cursor = subpathStart = command.to;
      active = true;
      continue;
    }
    if (command.kind === 'close') {
      // 闭合直线的两端已在已绘制段中；孤立 move 后的 close 不贡献边界
      cursor = subpathStart;
      active = false;
      continue;
    }
    if (command.kind === 'arc' || command.kind === 'ellipseArc') {
      const start = commandArcStart(command);
      if (!active) subpathStart = start;
      else if (cursor) include(cursor); // 当前点到弧起点的隐式连线
      cursor = start;
    } else {
      cursor ??= command.kind === 'quad' ? command.control : command.kind === 'cubic' ? command.control1 : command.to;
      subpathStart ??= cursor;
    }
    active = true;
    if (command.kind === 'line') {
      include(cursor);
      include(command.to);
      cursor = command.to;
    } else {
      const segment = toPathCurveSegment(command, cursor);
      const x = curve.projectedRange(segment, [1, 0]);
      const y = curve.projectedRange(segment, [0, 1]);
      include([x.min, y.min]);
      include([x.max, y.max]);
      cursor = commandEndpoint(command) ?? undefined;
    }
  }
  return minX === Infinity ? undefined : boundsToRect({ minX, minY, maxX, maxY });
};
