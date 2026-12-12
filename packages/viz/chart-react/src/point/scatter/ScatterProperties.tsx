import type { IRScatterChartProperties } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `ScatterProperties` 组件的属性 */
export type ScatterPropertiesProps = IRScatterChartProperties;

/** 声明散点图的常量视觉与留白属性，作为 `<ScatterChart>` 的直接子声明使用 */
export const ScatterProperties: FC<ScatterPropertiesProps> = () => null;
ScatterProperties.displayName = ChartDisplayName.ScatterProperties;
