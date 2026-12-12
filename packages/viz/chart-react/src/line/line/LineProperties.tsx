import type { IRLineChartProperties } from '@retikz/chart/line';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `LineProperties` 组件的属性 */
export type LinePropertiesProps = IRLineChartProperties;

/** 声明折线图的常量视觉与连接属性，作为 `<LineChart>` 的直接子声明使用 */
export const LineProperties: FC<LinePropertiesProps> = () => null;
LineProperties.displayName = ChartDisplayName.LineProperties;
