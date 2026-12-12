import type { IRStripChartProperties } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `StripProperties` 组件的属性 */
export type StripPropertiesProps = IRStripChartProperties;

/** 声明条带图的抖动、视觉与留白属性，作为 `<StripChart>` 的直接子声明使用 */
export const StripProperties: FC<StripPropertiesProps> = () => null;
StripProperties.displayName = ChartDisplayName.StripProperties;
