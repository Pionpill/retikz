import type { IRStripChart } from '@retikz/chart/point';
import type { FC } from 'react';

import type { ChartMarkOf } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';

/** 条带图作者侧图元的完整 Source IR 载荷 */
export type StripChartMark = Extract<ChartMarkOf<IRStripChart>, { kind: 'strip' }>;

/** `StripMark` 组件的属性，`kind` 由组件身份固定为 `'strip'` */
export type StripMarkProps = Omit<StripChartMark, 'kind'>;

/** 声明条带图的附加或覆盖图元，作为 `<StripChart>` 的直接子声明使用 */
export const StripMark: FC<StripMarkProps> = () => null;
StripMark.displayName = ChartDisplayName.StripMark;
