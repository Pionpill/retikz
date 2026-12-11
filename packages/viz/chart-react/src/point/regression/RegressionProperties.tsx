import type { IRRegressionChartProperties } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `RegressionProperties` 组件的属性 */
export type RegressionPropertiesProps = IRRegressionChartProperties;

/** 声明回归图的拟合方法、采样区间、观测点与趋势线属性，作为 `<RegressionChart>` 的直接子声明使用 */
export const RegressionProperties: FC<RegressionPropertiesProps> = () => null;
RegressionProperties.displayName = ChartDisplayName.RegressionProperties;
