import type { LineChartOptions } from '@retikz/chart-vanilla/line';
import { lineChartInputEmbedAdapter } from '@retikz/chart-vanilla/line';
import type { IRLineChart } from '@retikz/chart/line';

import type { TypedChartCommonProps } from '../../_authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';
import { collectLineChartDeclarations } from './declaration-collection';

/**
 * Line Chart React 属性
 */
export type LineChartProps = TypedChartCommonProps<IRLineChart>;

/** 组装 Line 声明并复用 Vanilla factory 的 React Chart 组件 */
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
