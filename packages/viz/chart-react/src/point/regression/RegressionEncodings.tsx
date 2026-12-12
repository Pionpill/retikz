import type { IRRegressionChartEncodings } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `RegressionEncodings` 组件的属性 */
export type RegressionEncodingsProps = IRRegressionChartEncodings;

/** 声明回归图的精确字段映射，作为 `<RegressionChart>` 的直接子声明使用 */
export const RegressionEncodings: FC<RegressionEncodingsProps> = () => null;
RegressionEncodings.displayName = ChartDisplayName.RegressionEncodings;
