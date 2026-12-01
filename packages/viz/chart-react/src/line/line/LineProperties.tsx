import type { IRLineChartProperties } from '@retikz/chart/line';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** LineProperties React 属性 */
export type LinePropertiesProps = IRLineChartProperties;

/** Line member 常量属性声明组件 */
export const LineProperties: FC<LinePropertiesProps> = () => null;
LineProperties.displayName = ChartDisplayName.LineProperties;
