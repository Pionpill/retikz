import type { IRStripChart } from '@retikz/chart/point';

import type { InputTypedChart, InputChartCommon } from '../../_authoring';

/** 条带图 `normalizeStripChart` 接受的无框架源组装输入类型 */
export type InputStripChart = InputTypedChart<IRStripChart>;

/** 条带图 `stripChart` 工厂函数接受的完整配置选项 */
export type StripChartOptions = InputChartCommon<IRStripChart> &
  Pick<InputStripChart, 'encodings' | 'properties' | 'guides' | 'marks'>;
