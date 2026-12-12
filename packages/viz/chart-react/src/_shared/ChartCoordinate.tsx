import type { InputChartCoordinate } from '@retikz/chart-vanilla';
import type { FC } from 'react';

import { ChartDisplayName } from '../display-name';

/** `ChartCoordinate` 声明组件的属性 */
export type ChartCoordinateProps = Readonly<{
  /** 坐标系名称简写或完整的 Plot 坐标系操作配置 */
  coordinate: InputChartCoordinate;
}>;

/** 声明图表根级坐标系，作为具体图表组件的直接子声明使用 */
export const ChartCoordinate: FC<ChartCoordinateProps> = () => null;
ChartCoordinate.displayName = ChartDisplayName.ChartCoordinate;
