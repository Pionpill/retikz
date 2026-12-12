import type { IRLineChart } from '@retikz/chart/line';
import type { FC } from 'react';

import type { ChartMarkOf } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';

/** 折线图作者侧图元的完整 Source IR 载荷 */
export type LineChartMark = Extract<ChartMarkOf<IRLineChart>, { kind: 'line' }>;

/** `LineMark` 组件的属性，`kind` 由组件身份固定为 `'line'` */
export type LineMarkProps = Omit<LineChartMark, 'kind'>;

/** 声明折线图的附加或覆盖图元，作为 `<LineChart>` 的直接子声明使用 */
export const LineMark: FC<LineMarkProps> = () => null;
LineMark.displayName = ChartDisplayName.LineMark;
