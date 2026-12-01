import type { IRSlopeChartProperties } from '@retikz/chart/line';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** SlopeProperties React 属性 */
export type SlopePropertiesProps = IRSlopeChartProperties;

/** Slope member 常量属性声明组件 */
export const SlopeProperties: FC<SlopePropertiesProps> = () => null;
SlopeProperties.displayName = ChartDisplayName.SlopeProperties;
