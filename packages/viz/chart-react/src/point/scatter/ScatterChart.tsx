import type { ScatterChartOptions } from '@retikz/chart-vanilla/point';
import { scatterChartInputEmbedAdapter } from '@retikz/chart-vanilla/point';
import type { IRScatterChart } from '@retikz/chart/point';

import type { TypedChartCommonProps } from '../../_authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';
import { collectScatterChartDeclarations } from './declaration-collection';

/**
 * ScatterChart React 根属性
 */
export type ScatterChartProps = TypedChartCommonProps<IRScatterChart>;

/** Scatter 具体类型的 Chart React 组件 */
export const ScatterChart = createTypedChartComponent<ScatterChartProps, IRScatterChart, ScatterChartOptions>(
  ChartDisplayName.ScatterChart,
  props =>
    createTypedChartInput<ScatterChartProps, IRScatterChart, ScatterChartOptions>(
      props,
      collectScatterChartDeclarations(props.children),
      'ScatterEncodings',
    ),
  scatterChartInputEmbedAdapter,
);
