import type { IRBubbleChartEncodings } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `BubbleEncodings` 组件的属性 */
export type BubbleEncodingsProps = IRBubbleChartEncodings;

/** 声明气泡图的精确字段映射，作为 `<BubbleChart>` 的直接子声明使用 */
export const BubbleEncodings: FC<BubbleEncodingsProps> = () => null;
BubbleEncodings.displayName = ChartDisplayName.BubbleEncodings;
