import type { SlopeChartOptions } from '@retikz/chart-vanilla/line';
import { slopeChartInputEmbedAdapter } from '@retikz/chart-vanilla/line';
import type { IRSlopeChart } from '@retikz/chart/line';

import type { TypedChartCommonProps } from '../../_authoring';
import { createTypedChartComponent, createTypedChartInput } from '../../_authoring';
import { ChartDisplayName } from '../../display-name';
import { collectSlopeChartDeclarations } from './declaration-collection';

/** `SlopeChart` 组件的根级属性 */
export type SlopeChartProps = TypedChartCommonProps<IRSlopeChart>;

/** 坡度图 React 组件，支持独立渲染或嵌入外层 `<Layout>`，可通过根属性或子声明配置数据、编码与样式 */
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
