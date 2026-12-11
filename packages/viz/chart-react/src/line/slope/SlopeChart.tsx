import type { SlopeChartOptions } from '@retikz/chart-vanilla/line';
import { slopeChartInputEmbedAdapter } from '@retikz/chart-vanilla/line';
import type { IRSlopeChart } from '@retikz/chart/line';

import type { TypedChartCommonProps } from '../../_authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';
import { collectSlopeChartDeclarations } from './declaration-collection';

/**
 * Slope Chart React 属性
 */
export type SlopeChartProps = TypedChartCommonProps<IRSlopeChart>;

/** 组装 Slope 声明并复用 Vanilla factory 的 React Chart 组件 */
export const SlopeChart = createTypedChartComponent<SlopeChartProps, IRSlopeChart, SlopeChartOptions>(
  ChartDisplayName.SlopeChart,
  props =>
    createTypedChartInput<SlopeChartProps, IRSlopeChart, SlopeChartOptions>(
      props,
      collectSlopeChartDeclarations(props.children),
      'SlopeEncodings',
    ),
  slopeChartInputEmbedAdapter,
);
