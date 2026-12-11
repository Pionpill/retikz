import type { IRRangedDotChartEncodings } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `RangedDotEncodings` 组件的属性 */
export type RangedDotEncodingsProps = IRRangedDotChartEncodings;

/** 声明范围点图的精确字段映射，作为 `<RangedDotChart>` 的直接子声明使用 */
export const RangedDotEncodings: FC<RangedDotEncodingsProps> = () => null;
RangedDotEncodings.displayName = ChartDisplayName.RangedDotEncodings;
