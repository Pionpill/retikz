/** 角度区间（单位：度），描述沿屏幕坐标系的有向扫描范围 */
export type AngleRange = {
  /** 规范化后的起始角（度） */
  start: number;
  /** 规范化后的终止角（度），满足 `start <= end <= start + 360` */
  end: number;
  /** 起止角的中分角（度） */
  mid: number;
};

/** 角度（degree）转弧度（radian）的乘数 */
export const DEG_TO_RAD = Math.PI / 180;

/** 弧度（radian）转角度（degree）的乘数 */
export const RAD_TO_DEG = 180 / Math.PI;

/**
 * 将角度规范化到 `[0, 360)` 区间
 * @param degrees 输入角度（度）
 * @returns 等价的 `[0, 360)` 角度值
 */
export const normalizeDegrees = (degrees: number): number => {
  const normalized = degrees % 360;
  return normalized < 0 ? normalized + 360 : normalized;
};

/**
 * 将角度规范化为绝对值最小的表示，范围为 `[-180, 180]`
 * @param degrees 输入角度（度）
 * @returns 等价的 `[-180, 180]` 有符号角度值
 */
export const normalizeSignedDegrees = (degrees: number): number => {
  const normalized = normalizeDegrees(degrees);
  return normalized > 180 ? normalized - 360 : normalized;
};

/**
 * 规范化起止角区间，保证 `start <= end <= start + 360` 并计算中分角
 * @description 沿屏幕坐标系顺时针方向（角度递增）从 `startAngle` 扫到 `endAngle`；当 `endAngle < startAngle` 时视为跨过 360°
 * @param startAngle 起始角（度）
 * @param endAngle 终止角（度）
 * @returns 规范化后的起止角与中分角
 */
export const normalizeAngleRange = (startAngle: number, endAngle: number): AngleRange => {
  const k = Math.max(0, Math.ceil((startAngle - endAngle) / 360));
  const end = Math.min(endAngle + 360 * k, startAngle + 360);
  return { start: startAngle, end, mid: (startAngle + end) / 2 };
};

/**
 * 按指定扫描方向调整终止角，使 `start` 到 `end` 的跨度不超过一整圈
 * @description `start === end` 时保持零跨度不变；跨度为 360° 的非零整数倍时，顺时针返回 `+360°`，逆时针返回 `-360°`
 * @param start 起始角（度）
 * @param end 原始终止角（度）
 * @param counterClockwise 是否沿屏幕坐标系逆时针（角度递减）扫描
 * @returns 对齐扫描方向后的起止角
 */
export const alignAngleSweep = (
  start: number,
  end: number,
  counterClockwise: boolean,
): { start: number; end: number } => {
  const sweep = end - start;
  if (sweep === 0) return { start, end: start };

  const normalized = normalizeDegrees(sweep);
  const alignedSweep = counterClockwise
    ? normalized === 0
      ? -360
      : normalized - 360
    : normalized === 0
      ? 360
      : normalized;

  return { start, end: start + alignedSweep };
};
