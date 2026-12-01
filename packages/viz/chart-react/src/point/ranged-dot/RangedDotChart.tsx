import type { InputRangedDotChartEmbed } from '@retikz/chart-vanilla/point';
import { rangedDotChartInputEmbedAdapter } from '@retikz/chart-vanilla/point';
import type { IRRangedDotChart } from '@retikz/chart/point';

import type { TypedChartCommonProps } from '../../authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../authoring';
import { ChartDisplayName } from '../../display-name';
import { collectRangedDotChartDeclarations } from './declaration-collection';

/**
 * Ranged Dot Chart React 属性
 */
export type RangedDotChartProps = TypedChartCommonProps<IRRangedDotChart>;

/** 组装 Ranged Dot 声明并复用 Vanilla factory 的 React Chart 组件 */
export const RangedDotChart = createTypedChartComponent<
  RangedDotChartProps,
  IRRangedDotChart,
  InputRangedDotChartEmbed
>(
  ChartDisplayName.RangedDotChart,
  props =>
    createTypedChartInput<RangedDotChartProps, IRRangedDotChart, InputRangedDotChartEmbed>(
      props,
      collectRangedDotChartDeclarations(props.children),
      'RangedDotEncodings',
    ),
  rangedDotChartInputEmbedAdapter,
);
