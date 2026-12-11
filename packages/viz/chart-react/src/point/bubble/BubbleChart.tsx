import type { BubbleChartOptions } from '@retikz/chart-vanilla/point';
import { bubbleChartInputEmbedAdapter } from '@retikz/chart-vanilla/point';
import type { IRBubbleChart } from '@retikz/chart/point';

import type { TypedChartCommonProps } from '../../_authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';
import { collectBubbleChartDeclarations } from './declaration-collection';

/** `BubbleChart` 组件的根级属性 */
export type BubbleChartProps = TypedChartCommonProps<IRBubbleChart>;

/** 气泡图 React 组件，支持独立渲染或嵌入外层 `<Layout>`，可通过根属性或子声明配置数据、编码与样式 */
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
