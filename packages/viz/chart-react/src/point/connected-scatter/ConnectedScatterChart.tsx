import type { ConnectedScatterChartOptions } from '@retikz/chart-vanilla/point';
import { connectedScatterChartInputEmbedAdapter } from '@retikz/chart-vanilla/point';
import type { IRConnectedScatterChart } from '@retikz/chart/point';

import type { TypedChartCommonProps } from '../../_authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';
import { collectConnectedScatterChartDeclarations } from './declaration-collection';

/**
 * Connected Scatter Chart React 属性
 */
export type ConnectedScatterChartProps = TypedChartCommonProps<IRConnectedScatterChart>;

/** 组装 Connected Scatter 声明并复用 Vanilla factory 的 React Chart 组件 */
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
