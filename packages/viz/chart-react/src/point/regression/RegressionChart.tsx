import type { RegressionChartOptions } from '@retikz/chart-vanilla/point';
import { regressionChartInputEmbedAdapter } from '@retikz/chart-vanilla/point';
import type { IRRegressionChart } from '@retikz/chart/point';

import type { TypedChartCommonProps } from '../../_authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';
import { collectRegressionChartDeclarations } from './declaration-collection';

/** `RegressionChart` 组件的根级属性 */
export type RegressionChartProps = TypedChartCommonProps<IRRegressionChart>;

/** 回归图 React 组件，支持独立渲染或嵌入外层 `<Layout>`，可通过根属性或子声明配置数据、编码、拟合与样式 */
export const RegressionChart = createTypedChartComponent<
  RegressionChartProps,
  IRRegressionChart,
  RegressionChartOptions
>(
  ChartDisplayName.RegressionChart,
  props =>
    createTypedChartInput<RegressionChartProps, IRRegressionChart, RegressionChartOptions>(
      props,
      collectRegressionChartDeclarations(props.children),
      'RegressionEncodings',
    ),
  regressionChartInputEmbedAdapter,
);
