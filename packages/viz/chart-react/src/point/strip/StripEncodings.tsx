import type { IRStripChartEncodings } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `StripEncodings` 组件的属性 */
export type StripEncodingsProps = IRStripChartEncodings;

/** 声明条带图的精确字段映射，作为 `<StripChart>` 的直接子声明使用 */
export const StripEncodings: FC<StripEncodingsProps> = () => null;
StripEncodings.displayName = ChartDisplayName.StripEncodings;
