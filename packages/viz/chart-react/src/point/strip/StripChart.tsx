import type { InputStripChartEmbed } from '@retikz/chart-vanilla/point';
import { stripChartInputEmbedAdapter } from '@retikz/chart-vanilla/point';
import type { IRStripChart } from '@retikz/chart/point';

import type { TypedChartCommonProps } from '../../authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../authoring';
import { ChartDisplayName } from '../../display-name';
import { collectStripChartDeclarations } from './declaration-collection';

/**
 * StripChart React 根属性
 */
export type StripChartProps = TypedChartCommonProps<IRStripChart>;

/** Strip 具体类型的 Chart React 组件 */
export const StripChart = createTypedChartComponent<StripChartProps, IRStripChart, InputStripChartEmbed>(
  ChartDisplayName.StripChart,
  props =>
    createTypedChartInput<StripChartProps, IRStripChart, InputStripChartEmbed>(
      props,
      collectStripChartDeclarations(props.children),
      'StripEncodings',
    ),
  stripChartInputEmbedAdapter,
);
