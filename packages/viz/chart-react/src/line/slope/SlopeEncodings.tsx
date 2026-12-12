import type { IRSlopeChartEncodings } from '@retikz/chart/line';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `SlopeEncodings` 组件的属性 */
export type SlopeEncodingsProps = IRSlopeChartEncodings;

/** 声明坡度图的精确字段映射，作为 `<SlopeChart>` 的直接子声明使用 */
export const SlopeEncodings: FC<SlopeEncodingsProps> = () => null;
SlopeEncodings.displayName = ChartDisplayName.SlopeEncodings;
