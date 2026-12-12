import type { IRConnectedScatterChart } from '@retikz/chart/point';
import type { FC } from 'react';

import type { ChartMarkOf } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';

/** 连接散点图作者侧图元的完整 Source IR 载荷 */
export type ConnectedScatterChartMark = Extract<ChartMarkOf<IRConnectedScatterChart>, { kind: 'connected-scatter' }>;

/** `ConnectedScatterMark` 组件的属性，`kind` 由组件身份固定为 `'connected-scatter'` */
export type ConnectedScatterMarkProps = Omit<ConnectedScatterChartMark, 'kind'>;

/** 声明连接散点图的附加或覆盖图元，作为 `<ConnectedScatterChart>` 的直接子声明使用 */
export const ConnectedScatterMark: FC<ConnectedScatterMarkProps> = () => null;
ConnectedScatterMark.displayName = ChartDisplayName.ConnectedScatterMark;
