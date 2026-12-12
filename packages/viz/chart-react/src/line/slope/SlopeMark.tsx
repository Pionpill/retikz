import type { IRSlopeChart } from '@retikz/chart/line';
import type { FC } from 'react';

import type { ChartMarkOf } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';

/** 坡度图作者侧图元的完整 Source IR 载荷 */
export type SlopeChartMark = Extract<ChartMarkOf<IRSlopeChart>, { kind: 'slope' }>;

/** `SlopeMark` 组件的属性，`kind` 由组件身份固定为 `'slope'` */
export type SlopeMarkProps = Omit<SlopeChartMark, 'kind'>;

/** 声明坡度图的附加或覆盖图元，作为 `<SlopeChart>` 的直接子声明使用 */
export const SlopeMark: FC<SlopeMarkProps> = () => null;
SlopeMark.displayName = ChartDisplayName.SlopeMark;
