import type { IRLineChartEncodings } from '@retikz/chart/line';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** LineEncodings React 属性 */
export type LineEncodingsProps = IRLineChartEncodings;

/** Line 精确字段映射声明组件 */
export const LineEncodings: FC<LineEncodingsProps> = () => null;
LineEncodings.displayName = ChartDisplayName.LineEncodings;
