import { DEG_TO_RAD, normalizeDegrees } from './angle';
import type { Position } from './point';

/** 圆弧外接候选点的计算参数 */
export type InputArcBoundingCandidates = {
  /** 圆心坐标 */
  center: Position;
  /** 圆弧半径 */
  radius: number;
  /** 起始角（度） */
  startAngleDeg: number;
  /** 终止角（度） */
  endAngleDeg: number;
};

/** 圆弧角度区间判定的输入参数 */
export type InputArcSweepAngle = {
  /** 起始角（度） */
  startAngleDeg: number;
  /** 终止角（度） */
  endAngleDeg: number;
  /** 待判定角度（度） */
  angleDeg: number;
  /**
   * 角度容差（度）
   * @default 1e-7
   */
  toleranceDeg?: number;
};

/** 椭圆弧参数点计算的参数 */
export type InputEllipseArcAnglePoint = {
  /** 椭圆中心坐标 */
  center: Position;
  /** x 方向半轴长度 */
  radiusX: number;
  /** y 方向半轴长度 */
  radiusY: number;
  /** 参数角（度） */
  angleDeg: number;
};

/** 椭圆弧外接候选点的计算参数 */
export type InputEllipseArcBoundingCandidates = Omit<InputEllipseArcAnglePoint, 'angleDeg'> & {
  /** 起始参数角（度） */
  startAngleDeg: number;
  /** 终止参数角（度） */
  endAngleDeg: number;
};

/**
 * 枚举角度区间内经过的坐标轴方向角（0°、90°、180°、270°）
 * @description 区间跨度达到一整圈时返回全部四个方向角
 */
const collectAxisAngles = (lowerAngle: number, upperAngle: number): Array<number> => {
  if (!Number.isFinite(lowerAngle) || !Number.isFinite(upperAngle)) return [];

  const span = upperAngle - lowerAngle;
  if (!Number.isFinite(span) || span >= 360) return [0, 90, 180, 270];

  const normalizedLowerAngle = normalizeDegrees(lowerAngle);
  const normalizedUpperAngle = normalizedLowerAngle + span;
  const startAxisIndex = Math.ceil(normalizedLowerAngle / 90);
  const endAxisIndex = Math.floor(normalizedUpperAngle / 90);
  const angles: Array<number> = [];

  for (let axisIndex = startAxisIndex; axisIndex <= endAxisIndex; axisIndex++) {
    angles.push(normalizeDegrees(axisIndex * 90));
  }

  return angles;
};

/**
 * 计算圆周上指定角度处的坐标点
 * @description 屏幕坐标系下 `0°` 指向 `+x`，`90°` 指向 `+y`（向下）
 * @param center 圆心坐标
 * @param radius 圆半径
 * @param angleDeg 角度（度）
 * @returns 圆周上的对应坐标
 */
export const pointAtArcAngle = (center: Position, radius: number, angleDeg: number): Position => {
  const angleRadians = angleDeg * DEG_TO_RAD;
  return [center[0] + Math.cos(angleRadians) * radius, center[1] + Math.sin(angleRadians) * radius];
};

/**
 * 收集圆弧计算外接矩形所需的极值候选点
 * @description 包含起点、终点，以及扫描区间内经过的所有坐标轴极值点（0°、90°、180°、270°）；会跳过与端点重合的轴向角，其余点不做去重
 * @param input 圆弧的圆心、半径与起止角
 * @returns 候选点坐标列表，可直接传给 `boundsOf` 计算精确外接范围
 */
export const collectArcBoundingCandidates = ({
  center,
  radius,
  startAngleDeg,
  endAngleDeg,
}: InputArcBoundingCandidates): Array<Position> =>
  collectEllipseArcBoundingCandidates({ center, radiusX: radius, radiusY: radius, startAngleDeg, endAngleDeg });

/**
 * 判断角度是否落在圆弧的扫描区间内（含端点与容差）
 * @description `endAngleDeg >= startAngleDeg` 时按屏幕顺时针扫描，反之按逆时针扫描；跨度达到整圆时恒返回 `true`
 * @param input 起止角、待判定角度与可选容差
 * @returns 角度落在扫描区间内时返回 `true`
 */
export const isAngleWithinArcSweep = ({
  startAngleDeg,
  endAngleDeg,
  angleDeg,
  toleranceDeg = 1e-7,
}: InputArcSweepAngle): boolean => {
  const span = endAngleDeg - startAngleDeg;
  const total = Math.abs(span);
  if (total >= 360 - toleranceDeg) return true; // 整圆

  const ccw = span < 0;
  const raw = ccw ? startAngleDeg - angleDeg : angleDeg - startAngleDeg;
  const swept = normalizeDegrees(raw);

  return swept <= total + toleranceDeg || swept >= 360 - toleranceDeg;
};

/**
 * 计算轴对齐椭圆上指定参数角处的坐标点
 * @description 角度方向与 `pointAtArcAngle` 一致；当 `radiusX !== radiusY` 时，参数角不一定等于从中心出发的真实极角
 * @param input 椭圆中心、半轴长度与参数角
 * @returns 椭圆周上的对应坐标
 */
export const pointAtEllipseArcAngle = ({ center, radiusX, radiusY, angleDeg }: InputEllipseArcAnglePoint): Position => {
  const angleRadians = angleDeg * DEG_TO_RAD;
  return [center[0] + Math.cos(angleRadians) * radiusX, center[1] + Math.sin(angleRadians) * radiusY];
};

/**
 * 收集轴对齐椭圆弧计算外接矩形所需的极值候选点
 * @description 仅适用于未旋转的轴对齐椭圆弧；包含起终点及扫描区间内经过的 0°、90°、180°、270° 参数角点，跳过与端点重合的轴向角
 * @param input 椭圆中心、半轴长度与起止参数角
 * @returns 候选点坐标列表，可直接传给 `boundsOf` 计算精确外接范围
 */
export const collectEllipseArcBoundingCandidates = ({
  center,
  radiusX,
  radiusY,
  startAngleDeg,
  endAngleDeg,
}: InputEllipseArcBoundingCandidates): Array<Position> => {
  const points: Array<Position> = [
    pointAtEllipseArcAngle({ center, radiusX, radiusY, angleDeg: startAngleDeg }),
    pointAtEllipseArcAngle({ center, radiusX, radiusY, angleDeg: endAngleDeg }),
  ];
  const lowerAngle = Math.min(startAngleDeg, endAngleDeg);
  const upperAngle = Math.max(startAngleDeg, endAngleDeg);
  const normalizedStartAngle = normalizeDegrees(startAngleDeg);
  const normalizedEndAngle = normalizeDegrees(endAngleDeg);

  for (const angle of collectAxisAngles(lowerAngle, upperAngle)) {
    if (angle === normalizedStartAngle || angle === normalizedEndAngle) continue;
    points.push(pointAtEllipseArcAngle({ center, radiusX, radiusY, angleDeg: angle }));
  }

  return points;
};
