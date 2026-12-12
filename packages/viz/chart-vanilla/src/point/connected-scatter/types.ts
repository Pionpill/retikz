import type { IRConnectedScatterChart } from '@retikz/chart/point';

import type { InputTypedChart, InputChartCommon } from '../../_authoring';

/** 连接散点图 `normalizeConnectedScatterChart` 接受的无框架源组装输入类型 */
export type InputConnectedScatterChart = InputTypedChart<IRConnectedScatterChart>;

/** 连接散点图 `connectedScatterChart` 工厂函数接受的完整配置选项 */
export type ConnectedScatterChartOptions = InputChartCommon<IRConnectedScatterChart> &
  Pick<InputConnectedScatterChart, 'encodings' | 'properties' | 'guides' | 'marks'>;
