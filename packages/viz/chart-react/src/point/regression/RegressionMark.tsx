import type { IRRegressionChart } from '@retikz/chart/point';
import type { FC } from 'react';

import type { ChartMarkOf } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';

/** 回归图作者侧图元的完整 Source IR 载荷 */
export type RegressionChartMark = Extract<ChartMarkOf<IRRegressionChart>, { kind: 'regression' }>;

/** `RegressionMark` 组件的属性，`kind` 由组件身份固定为 `'regression'` */
export type RegressionMarkProps = Omit<RegressionChartMark, 'kind'>;

/** 声明回归图的附加或覆盖图元，作为 `<RegressionChart>` 的直接子声明使用 */
export const RegressionMark: FC<RegressionMarkProps> = () => null;
RegressionMark.displayName = ChartDisplayName.RegressionMark;
