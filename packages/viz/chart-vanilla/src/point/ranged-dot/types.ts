import type { IRRangedDotChart } from '@retikz/chart/point';

import type { InputTypedChart, InputChartCommon } from '../../_authoring';

/** 范围点图 `normalizeRangedDotChart` 接受的无框架源组装输入类型 */
export type InputRangedDotChart = InputTypedChart<IRRangedDotChart>;

/** 范围点图 `rangedDotChart` 工厂函数接受的完整配置选项 */
export type RangedDotChartOptions = InputChartCommon<IRRangedDotChart> &
  Pick<InputRangedDotChart, 'encodings' | 'properties' | 'guides' | 'marks'>;
