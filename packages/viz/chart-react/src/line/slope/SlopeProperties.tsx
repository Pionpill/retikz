import type { IRSlopeChartProperties } from '@retikz/chart/line';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `SlopeProperties` 组件的属性 */
export type SlopePropertiesProps = IRSlopeChartProperties;

/** 声明坡度图的阶段名称、连线、端点与标签属性，作为 `<SlopeChart>` 的直接子声明使用 */
export const SlopeProperties: FC<SlopePropertiesProps> = () => null;
SlopeProperties.displayName = ChartDisplayName.SlopeProperties;
