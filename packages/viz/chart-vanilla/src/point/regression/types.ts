import type { IRRegressionChart } from '@retikz/chart/point';

import type { InputTypedChart, InputChartCommon } from '../../_authoring';

/** 回归图 `normalizeRegressionChart` 接受的无框架源组装输入类型 */
export type InputRegressionChart = InputTypedChart<IRRegressionChart>;

/** 回归图 `regressionChart` 工厂函数接受的完整配置选项 */
export type RegressionChartOptions = InputChartCommon<IRRegressionChart> &
  Pick<InputRegressionChart, 'encodings' | 'properties' | 'guides' | 'marks'>;
