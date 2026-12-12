import type { IRRangedDotChartProperties } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `RangedDotProperties` 组件的属性 */
export type RangedDotPropertiesProps = IRRangedDotChartProperties;

/** 声明范围点图的端点、连接线与留白属性，作为 `<RangedDotChart>` 的直接子声明使用 */
export const RangedDotProperties: FC<RangedDotPropertiesProps> = () => null;
RangedDotProperties.displayName = ChartDisplayName.RangedDotProperties;
