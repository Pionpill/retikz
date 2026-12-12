import type { IRScatterChart } from '@retikz/chart/point';

import type { InputTypedChart, InputChartCommon } from '../../_authoring';

/** 散点图 `normalizeScatterChart` 接受的无框架源组装输入类型 */
export type InputScatterChart = InputTypedChart<IRScatterChart>;

/** 散点图 `scatterChart` 工厂函数接受的完整配置选项 */
export type ScatterChartOptions = InputChartCommon<IRScatterChart> &
  Pick<InputScatterChart, 'encodings' | 'properties' | 'guides' | 'marks'>;
