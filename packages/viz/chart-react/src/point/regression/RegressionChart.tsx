import type { InputRegressionChartEmbed } from '@retikz/chart-vanilla/point';
import { regressionChartInputEmbedAdapter } from '@retikz/chart-vanilla/point';
import type { IRRegressionChart } from '@retikz/chart/point';

import type { TypedChartCommonProps } from '../../authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../authoring';
import { ChartDisplayName } from '../../display-name';
import { collectRegressionChartDeclarations } from './declaration-collection';

/**
 * RegressionChart React 根属性
 */
export type RegressionChartProps = TypedChartCommonProps<IRRegressionChart>;

/** Regression 具体类型的 Chart React 组件 */
export const RegressionChart = createTypedChartComponent<
  RegressionChartProps,
  IRRegressionChart,
  InputRegressionChartEmbed
>(
  ChartDisplayName.RegressionChart,
  props =>
    createTypedChartInput<RegressionChartProps, IRRegressionChart, InputRegressionChartEmbed>(
      props,
      collectRegressionChartDeclarations(props.children),
      'RegressionEncodings',
    ),
  regressionChartInputEmbedAdapter,
);
