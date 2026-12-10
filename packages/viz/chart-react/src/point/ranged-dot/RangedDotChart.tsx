import type { RangedDotChartOptions } from '@retikz/chart-vanilla/point';
import { rangedDotChartInputEmbedAdapter } from '@retikz/chart-vanilla/point';
import type { IRRangedDotChart } from '@retikz/chart/point';

import type { TypedChartCommonProps } from '../../_authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';
import { collectRangedDotChartDeclarations } from './declaration-collection';

/**
 * Ranged Dot Chart React 属性
 */
export type RangedDotChartProps = TypedChartCommonProps<IRRangedDotChart>;

/** 组装 Ranged Dot 声明并复用 Vanilla factory 的 React Chart 组件 */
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
