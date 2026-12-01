import type { IRRangedDotChartProperties } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** RangedDotProperties React 属性 */
export type RangedDotPropertiesProps = IRRangedDotChartProperties;

/** Ranged Dot member 常量属性声明组件 */
export const RangedDotProperties: FC<RangedDotPropertiesProps> = () => null;
RangedDotProperties.displayName = ChartDisplayName.RangedDotProperties;
