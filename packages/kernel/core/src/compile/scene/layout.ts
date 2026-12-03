import type { AxisAlignedBounds, BoundsRect } from '@retikz/math';
import { boundsToRect, expandBounds, isFiniteBoundsRect, isPositiveBoundsRect } from '@retikz/math';

import { RetikzCoreError, RetikzCoreErrorCode } from '../../error';
import type { IRViewBox } from '../../schemas';

/** 对 layout 四字段应用输出精度 */
const roundLayout = ({ height, width, x, y }: BoundsRect, round: (n: number) => number): BoundsRect => ({
  x: round(x),
  y: round(y),
  width: round(width),
  height: round(height),
});

/**
 * 根据累计几何边界与外边距计算场景布局矩形；无几何内容时返回 `100×100` 兜底矩形
 * @param bounds 场景累计轴对齐边界
 * @param padding 四周附加的外边距
 * @param round 输出精度取整函数
 * @returns 有限的场景布局矩形
 * @throws 计算或取整后出现非有限坐标时抛出 `RetikzCoreError`
 */
export const calculateLayoutFromBounds = (
  bounds: AxisAlignedBounds | undefined,
  padding: number,
  round: (n: number) => number,
): BoundsRect => {
  if (bounds === undefined) return { x: 0, y: 0, width: 100, height: 100 };
  const padded = expandBounds(bounds, { left: padding, right: padding, top: padding, bottom: padding });
  const layout = roundLayout(boundsToRect(padded), round);

  if (!isFiniteBoundsRect(layout)) {
    throw new RetikzCoreError(
      RetikzCoreErrorCode.Compile,
      `Scene layout produced non-finite bounds (x=${String(layout.x)}, y=${String(layout.y)}, width=${String(layout.width)}, height=${String(layout.height)}); check geometry, padding, and rounding for numeric overflow.`,
    );
  }

  return layout;
};

/**
 * 将显式 `viewBox` 转换为场景布局矩形，并校验取整后坐标有限且宽高为正
 * @param viewBox 显式视口配置
 * @param round 输出精度取整函数
 * @returns 取整后的有效布局矩形
 * @throws 取整后坐标非有限或宽高非正时抛出 `RetikzCoreError`
 */
export const viewBoxToLayout = (viewBox: IRViewBox, round: (n: number) => number): BoundsRect => {
  const layout = roundLayout(viewBox, round);
  if (!isPositiveBoundsRect(layout)) {
    throw new RetikzCoreError(
      RetikzCoreErrorCode.Compile,
      `viewBox rounds to an invalid layout (x=${String(layout.x)}, y=${String(layout.y)}, width=${String(layout.width)}, height=${String(layout.height)}); check precision and coordinate magnitude.`,
    );
  }

  return layout;
};

/** 默认坐标输出小数位数 */
export const DEFAULT_PRECISION = 2;

/**
 * 创建按指定小数位取整的函数，并将 `-0` 规范化为 `0`
 * @param precision 保留的小数位数
 * @returns 数值取整函数
 */
export const createRound = (precision: number) => {
  const factor = 10 ** precision;
  return (n: number) => {
    const r = Math.round(n * factor) / factor;
    return r === 0 ? 0 : r;
  };
};
