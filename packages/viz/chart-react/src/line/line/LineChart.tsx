import type { LineChartOptions } from '@retikz/chart-vanilla/line';
import { lineChartInputEmbedAdapter } from '@retikz/chart-vanilla/line';
import type { IRLineChart } from '@retikz/chart/line';

import type { TypedChartCommonProps } from '../../_authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';
import { collectLineChartDeclarations } from './declaration-collection';

/** `LineChart` 组件的根级属性 */
export type LineChartProps = TypedChartCommonProps<IRLineChart>;

/** 折线图 React 组件，支持独立渲染或嵌入外层 `<Layout>`，可通过根属性或子声明配置数据、编码与样式 */
export const LineChart = createTypedChartComponent<LineChartProps, IRLineChart, LineChartOptions>(
  ChartDisplayName.LineChart,
  props =>
    createTypedChartInput<LineChartProps, IRLineChart, LineChartOptions>(
      props,
      collectLineChartDeclarations(props.children),
      'LineEncodings',
    ),
  lineChartInputEmbedAdapter,
);
