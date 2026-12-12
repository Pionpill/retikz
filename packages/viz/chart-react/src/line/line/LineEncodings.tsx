import type { IRLineChartEncodings } from '@retikz/chart/line';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `LineEncodings` 组件的属性 */
export type LineEncodingsProps = IRLineChartEncodings;

/** 声明折线图的精确字段映射，作为 `<LineChart>` 的直接子声明使用 */
export const LineEncodings: FC<LineEncodingsProps> = () => null;
LineEncodings.displayName = ChartDisplayName.LineEncodings;
