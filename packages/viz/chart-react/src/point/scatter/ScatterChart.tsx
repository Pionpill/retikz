import type { ScatterChartOptions } from '@retikz/chart-vanilla/point';
import { scatterChartInputEmbedAdapter } from '@retikz/chart-vanilla/point';
import type { IRScatterChart } from '@retikz/chart/point';

import type { TypedChartCommonProps } from '../../_authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';
import { collectScatterChartDeclarations } from './declaration-collection';

/** `ScatterChart` 组件的根级属性 */
export type ScatterChartProps = TypedChartCommonProps<IRScatterChart>;

/** 散点图 React 组件，支持独立渲染或嵌入外层 `<Layout>`，可通过根属性或子声明配置数据、编码与样式 */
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
