import type { ConnectedScatterChartOptions } from '@retikz/chart-vanilla/point';
import { connectedScatterChartInputEmbedAdapter } from '@retikz/chart-vanilla/point';
import type { IRConnectedScatterChart } from '@retikz/chart/point';

import type { TypedChartCommonProps } from '../../_authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';
import { collectConnectedScatterChartDeclarations } from './declaration-collection';

/** `ConnectedScatterChart` 组件的根级属性 */
export type ConnectedScatterChartProps = TypedChartCommonProps<IRConnectedScatterChart>;

/** 连接散点图 React 组件，支持独立渲染或嵌入外层 `<Layout>`，可通过根属性或子声明配置数据、编码与样式 */
export const ConnectedScatterChart = createTypedChartComponent<
  ConnectedScatterChartProps,
  IRConnectedScatterChart,
  ConnectedScatterChartOptions
>(
  ChartDisplayName.ConnectedScatterChart,
  props =>
    createTypedChartInput<ConnectedScatterChartProps, IRConnectedScatterChart, ConnectedScatterChartOptions>(
      props,
      collectConnectedScatterChartDeclarations(props.children),
      'ConnectedScatterEncodings',
    ),
  connectedScatterChartInputEmbedAdapter,
);
