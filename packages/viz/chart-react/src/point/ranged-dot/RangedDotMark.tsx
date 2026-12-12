import type { IRRangedDotChart } from '@retikz/chart/point';
import type { FC } from 'react';

import type { ChartMarkOf } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';

/** 范围点图作者侧图元的完整 Source IR 载荷 */
export type RangedDotChartMark = Extract<ChartMarkOf<IRRangedDotChart>, { kind: 'ranged-dot' }>;

/** `RangedDotMark` 组件的属性，`kind` 由组件身份固定为 `'ranged-dot'` */
export type RangedDotMarkProps = Omit<RangedDotChartMark, 'kind'>;

/** 声明范围点图的附加或覆盖图元，作为 `<RangedDotChart>` 的直接子声明使用 */
export const RangedDotMark: FC<RangedDotMarkProps> = () => null;
RangedDotMark.displayName = ChartDisplayName.RangedDotMark;
