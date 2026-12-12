import type { IRLineChart } from '@retikz/chart/line';

import type { InputTypedChart, InputChartCommon } from '../../_authoring';

/** 折线图 `normalizeLineChart` 接受的无框架源组装输入类型 */
export type InputLineChart = InputTypedChart<IRLineChart>;

/** 折线图 `lineChart` 工厂函数接受的完整配置选项 */
export type LineChartOptions = InputChartCommon<IRLineChart> &
  Pick<InputLineChart, 'encodings' | 'properties' | 'guides' | 'marks'>;
