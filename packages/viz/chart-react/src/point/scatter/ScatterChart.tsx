import type { InputScatterChartEmbed } from '@retikz/chart-vanilla/point';
import { scatterChartInputEmbedAdapter } from '@retikz/chart-vanilla/point';
import type { IRScatterChart } from '@retikz/chart/point';

import type { TypedChartCommonProps } from '../../authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../authoring';
import { ChartDisplayName } from '../../display-name';
import { collectScatterChartDeclarations } from './declaration-collection';

/**
 * ScatterChart React 根属性
 */
export type ScatterChartProps = TypedChartCommonProps<IRScatterChart>;

/** Scatter 具体类型的 Chart React 组件 */
export const ScatterChart = createTypedChartComponent<ScatterChartProps, IRScatterChart, InputScatterChartEmbed>(
  ChartDisplayName.ScatterChart,
  props =>
    createTypedChartInput<ScatterChartProps, IRScatterChart, InputScatterChartEmbed>(
      props,
      collectScatterChartDeclarations(props.children),
      'ScatterEncodings',
    ),
  scatterChartInputEmbedAdapter,
);
