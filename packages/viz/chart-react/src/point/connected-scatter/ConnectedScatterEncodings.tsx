import type { IRConnectedScatterChartEncodings } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** ConnectedScatterEncodings React 属性 */
export type ConnectedScatterEncodingsProps = IRConnectedScatterChartEncodings;

/** Connected Scatter 精确字段映射声明组件 */
export const ConnectedScatterEncodings: FC<ConnectedScatterEncodingsProps> = () => null;
ConnectedScatterEncodings.displayName = ChartDisplayName.ConnectedScatterEncodings;
