import type { StripChartOptions } from '@retikz/chart-vanilla/point';
import { stripChartInputEmbedAdapter } from '@retikz/chart-vanilla/point';
import type { IRStripChart } from '@retikz/chart/point';

import type { TypedChartCommonProps } from '../../_authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';
import { collectStripChartDeclarations } from './declaration-collection';

/** `StripChart` 组件的根级属性 */
export type StripChartProps = TypedChartCommonProps<IRStripChart>;

/** 条带图 React 组件，支持独立渲染或嵌入外层 `<Layout>`，可通过根属性或子声明配置数据、编码、抖动与样式 */
export const StripChart = createTypedChartComponent<StripChartProps, IRStripChart, StripChartOptions>(
  ChartDisplayName.StripChart,
  props =>
    createTypedChartInput<StripChartProps, IRStripChart, StripChartOptions>(
      props,
      collectStripChartDeclarations(props.children),
      'StripEncodings',
    ),
  stripChartInputEmbedAdapter,
);
