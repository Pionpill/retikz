import { DEG_TO_RAD, isFinitePoint, vector2 } from '@retikz/math';
import type { Position } from '@retikz/math';

import { RetikzCoreError, RetikzCoreErrorCode } from '../../../error';

/** 左右弯曲路径的默认角度，单位为度 */
export const DEFAULT_BEND_ANGLE = 30;

/** 曲线起点的默认出射角，单位为度 */
export const DEFAULT_BEND_OUT_ANGLE = 0;

/** 曲线终点的默认入射角，单位为度 */
export const DEFAULT_BEND_IN_ANGLE = 180;

/** 曲线默认松紧倍率 */
export const DEFAULT_BEND_LOOSENESS = 1;

/** 控制点坐标无效时报告错误 */
const assertFiniteBendControls = (control1: Position, control2: Position): void => {
  if (!isFinitePoint(control1) || !isFinitePoint(control2)) {
    throw new RetikzCoreError(
      RetikzCoreErrorCode.Geometry,
      'Bend produced a non-finite control point (looseness / angle too large); use smaller values.',
    );
  }
};

/**
 * 计算连接两点的弯曲三次贝塞尔控制点
 * @description 沿从 `from` 到 `to` 的行进方向向左或向右弯曲；起终点重合时返回两个重合点
 * @param from 曲线起点
 * @param to 曲线终点
 * @param direction 弯曲方向（相对行进方向的左侧或右侧）
 * @param bendAngle 弯曲角度（度）
 * @returns 两个三次贝塞尔控制点 `[control1, control2]`
 * @throws 计算出非有限控制点坐标时抛出 `RetikzCoreError`
 */
export const bendControlPoints = (
  from: Position,
  to: Position,
  direction: 'left' | 'right',
  bendAngle: number,
): [Position, Position] => {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const chord = Math.hypot(dx, dy);
  if (chord === 0)
    return [
      [from[0], from[1]],
      [from[0], from[1]],
    ];

  const sign = direction === 'left' ? 1 : -1;
  const nx = (dy / chord) * sign;
  const ny = (-dx / chord) * sign;

  const apexOffset = (chord / 2) * Math.tan((bendAngle * DEG_TO_RAD) / 2);
  const ctlOffset = (4 / 3) * apexOffset;

  const c1: Position = [from[0] + dx / 3 + ctlOffset * nx, from[1] + dy / 3 + ctlOffset * ny];
  const c2: Position = [from[0] + (2 * dx) / 3 + ctlOffset * nx, from[1] + (2 * dy) / 3 + ctlOffset * ny];
  assertFiniteBendControls(c1, c2);

  return [c1, c2];
};

/**
 * 按起止端方向角与松紧倍率计算三次贝塞尔控制点
 * @description 角度单位为度，松紧倍率越大，控制点离端点越远；起终点重合时退化为基准距离 1，可用于绘制自环
 * @param from 曲线起点
 * @param to 曲线终点
 * @param outAngle 起点出射方向角（度）
 * @param inAngle 终点入射方向角（度）
 * @param looseness 曲线松紧倍率，默认 `DEFAULT_BEND_LOOSENESS`（`1`）
 * @returns 两个三次贝塞尔控制点 `[control1, control2]`
 * @throws 计算出非有限控制点坐标时抛出 `RetikzCoreError`
 */
export const outInControlPoints = (
  from: Position,
  to: Position,
  outAngle: number,
  inAngle: number,
  looseness?: number,
): [Position, Position] => {
  const k = looseness ?? DEFAULT_BEND_LOOSENESS;
  const chord = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const distance = chord === 0 ? 1 : chord / 3;
  const d = k * distance;
  const outDir = vector2.fromAngleDegrees(outAngle);
  const inDir = vector2.fromAngleDegrees(inAngle);
  const c1: Position = [from[0] + d * outDir[0], from[1] + d * outDir[1]];
  const c2: Position = [to[0] + d * inDir[0], to[1] + d * inDir[1]];
  assertFiniteBendControls(c1, c2);

  return [c1, c2];
};
