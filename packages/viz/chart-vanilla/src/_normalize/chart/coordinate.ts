import type { IRPlotCoordinateOperation } from '@retikz/plot';

import type { InputChartCoordinate } from './types';

/**
 * 将坐标系名称简写归一化为 Plot 坐标系操作对象；传入对象配置或 `undefined` 时原样返回
 * @param coordinate 坐标系名称字符串或完整坐标系配置对象
 * @returns 归一化后的 Plot 坐标系操作对象或 `undefined`
 */
export const normalizeChartCoordinate = (
  coordinate: InputChartCoordinate | undefined,
): IRPlotCoordinateOperation | undefined => (typeof coordinate === 'string' ? { type: coordinate } : coordinate);
