import type { RangedDotChartOptions } from '@retikz/chart-vanilla/point';
import { rangedDotChartInputEmbedAdapter } from '@retikz/chart-vanilla/point';
import type { IRRangedDotChart } from '@retikz/chart/point';

import type { TypedChartCommonProps } from '../../_authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';
import { collectRangedDotChartDeclarations } from './declaration-collection';

/** `RangedDotChart` 组件的根级属性 */
export type RangedDotChartProps = TypedChartCommonProps<IRRangedDotChart>;

/** 范围点图 React 组件，支持独立渲染或嵌入外层 `<Layout>`，可通过根属性或子声明配置数据、编码与样式 */
export const RangedDotChart = createTypedChartComponent<RangedDotChartProps, IRRangedDotChart, RangedDotChartOptions>(
  ChartDisplayName.RangedDotChart,
  props =>
    createTypedChartInput<RangedDotChartProps, IRRangedDotChart, RangedDotChartOptions>(
      props,
      collectRangedDotChartDeclarations(props.children),
      'RangedDotEncodings',
    ),
  rangedDotChartInputEmbedAdapter,
);
