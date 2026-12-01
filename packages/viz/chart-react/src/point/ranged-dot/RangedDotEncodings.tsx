import type { IRRangedDotChartEncodings } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** RangedDotEncodings React 属性 */
export type RangedDotEncodingsProps = IRRangedDotChartEncodings;

/** Ranged Dot 精确字段映射声明组件 */
export const RangedDotEncodings: FC<RangedDotEncodingsProps> = () => null;
RangedDotEncodings.displayName = ChartDisplayName.RangedDotEncodings;
