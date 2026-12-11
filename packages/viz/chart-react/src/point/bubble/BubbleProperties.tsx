import type { IRBubbleChartProperties } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `BubbleProperties` 组件的属性 */
export type BubblePropertiesProps = IRBubbleChartProperties;

/** 声明气泡图的常量视觉与留白属性（不含常量 `size`），作为 `<BubbleChart>` 的直接子声明使用 */
export const BubbleProperties: FC<BubblePropertiesProps> = () => null;
BubbleProperties.displayName = ChartDisplayName.BubbleProperties;
