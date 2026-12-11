import type { IRScatterChartEncodings } from '@retikz/chart/point';
import type { FC } from 'react';

import { ChartDisplayName } from '../../display-name';

/** `ScatterEncodings` 组件的属性 */
export type ScatterEncodingsProps = IRScatterChartEncodings;

/** 声明散点图的精确字段映射，作为 `<ScatterChart>` 的直接子声明使用 */
export const ScatterEncodings: FC<ScatterEncodingsProps> = () => null;
ScatterEncodings.displayName = ChartDisplayName.ScatterEncodings;
