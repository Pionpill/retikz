import type { IRConnectedScatterChartProperties } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** ConnectedScatterProperties React 属性 */
export type ConnectedScatterPropertiesProps = IRConnectedScatterChartProperties;

/** Connected Scatter member 常量属性声明组件 */
export const ConnectedScatterProperties: FC<ConnectedScatterPropertiesProps> = () => null;
ConnectedScatterProperties.displayName = ChartDisplayName.ConnectedScatterProperties;
