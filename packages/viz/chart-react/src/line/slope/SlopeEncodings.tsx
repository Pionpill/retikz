import type { IRSlopeChartEncodings } from '@retikz/chart/line';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** SlopeEncodings React 属性 */
export type SlopeEncodingsProps = IRSlopeChartEncodings;

/** Slope 精确字段映射声明组件 */
export const SlopeEncodings: FC<SlopeEncodingsProps> = () => null;
SlopeEncodings.displayName = ChartDisplayName.SlopeEncodings;
