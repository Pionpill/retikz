import type { IRConnectedScatterChartProperties } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `ConnectedScatterProperties` 组件的属性 */
export type ConnectedScatterPropertiesProps = IRConnectedScatterChartProperties;

/** 声明连接散点图的配色模式、观测点、连线与留白属性，作为 `<ConnectedScatterChart>` 的直接子声明使用 */
export const ConnectedScatterProperties: FC<ConnectedScatterPropertiesProps> = () => null;
ConnectedScatterProperties.displayName = ChartDisplayName.ConnectedScatterProperties;
