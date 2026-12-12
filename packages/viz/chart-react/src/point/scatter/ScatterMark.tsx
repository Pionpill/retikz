import type { IRScatterChart } from '@retikz/chart/point';
import type { FC } from 'react';

import type { ChartMarkOf } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';

/** 散点图作者侧图元的完整 Source IR 载荷 */
export type ScatterChartMark = Extract<ChartMarkOf<IRScatterChart>, { kind: 'scatter' }>;

/** `ScatterMark` 组件的属性，`kind` 由组件身份固定为 `'scatter'` */
export type ScatterMarkProps = Omit<ScatterChartMark, 'kind'>;

/** 声明散点图的附加或覆盖图元，作为 `<ScatterChart>` 的直接子声明使用 */
export const ScatterMark: FC<ScatterMarkProps> = () => null;
ScatterMark.displayName = ChartDisplayName.ScatterMark;
