import type { IRScatterChart } from '@retikz/chart/point';
import type { FC } from 'react';

import type { ChartMarkOf } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';

/** Scatter Chart mark 的精确 Source payload */
export type ScatterChartMark = Extract<ChartMarkOf<IRScatterChart>, { kind: 'scatter' }>;

/** ScatterMark React 属性；组件身份固定 mark kind，不暴露 kind 字段 */
export type ScatterMarkProps = Omit<ScatterChartMark, 'kind'>;

/** Chart-owned Scatter mark 声明组件，只由直接父级 ScatterChart 吸收 */
export const ScatterMark: FC<ScatterMarkProps> = () => null;
ScatterMark.displayName = ChartDisplayName.ScatterMark;
