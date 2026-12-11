import type { BubbleChartOptions } from '@retikz/chart-vanilla/point';
import { bubbleChartInputEmbedAdapter } from '@retikz/chart-vanilla/point';
import type { IRBubbleChart } from '@retikz/chart/point';

import type { TypedChartCommonProps } from '../../_authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';
import { collectBubbleChartDeclarations } from './declaration-collection';

/**
 * BubbleChart React 根属性
 */
export type BubbleChartProps = TypedChartCommonProps<IRBubbleChart>;

/** Bubble 具体类型的 Chart React 组件 */
export const BubbleChart = createTypedChartComponent<BubbleChartProps, IRBubbleChart, BubbleChartOptions>(
  ChartDisplayName.BubbleChart,
  props =>
    createTypedChartInput<BubbleChartProps, IRBubbleChart, BubbleChartOptions>(
      props,
      collectBubbleChartDeclarations(props.children),
      'BubbleEncodings',
    ),
  bubbleChartInputEmbedAdapter,
);
