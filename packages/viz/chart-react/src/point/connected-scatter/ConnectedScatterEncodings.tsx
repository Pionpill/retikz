import type { IRConnectedScatterChartEncodings } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `ConnectedScatterEncodings` 组件的属性 */
export type ConnectedScatterEncodingsProps = IRConnectedScatterChartEncodings;

/** 声明连接散点图的精确字段映射，作为 `<ConnectedScatterChart>` 的直接子声明使用 */
export const ConnectedScatterEncodings: FC<ConnectedScatterEncodingsProps> = () => null;
ConnectedScatterEncodings.displayName = ChartDisplayName.ConnectedScatterEncodings;
