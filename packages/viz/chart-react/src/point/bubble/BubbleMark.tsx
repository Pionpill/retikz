import type { IRBubbleChart } from '@retikz/chart/point';
import type { FC } from 'react';

import type { ChartMarkOf } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';

/** 气泡图作者侧图元的完整 Source IR 载荷 */
export type BubbleChartMark = Extract<ChartMarkOf<IRBubbleChart>, { kind: 'bubble' }>;

/** `BubbleMark` 组件的属性，`kind` 由组件身份固定为 `'bubble'` */
export type BubbleMarkProps = Omit<BubbleChartMark, 'kind'>;

/** 声明气泡图的附加或覆盖图元，作为 `<BubbleChart>` 的直接子声明使用 */
export const BubbleMark: FC<BubbleMarkProps> = () => null;
BubbleMark.displayName = ChartDisplayName.BubbleMark;
