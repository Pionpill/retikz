import type { IRBubbleChart } from '@retikz/chart/point';

import type { InputTypedChart, InputChartCommon } from '../../_authoring';

/** 气泡图 `normalizeBubbleChart` 接受的无框架源组装输入类型 */
export type InputBubbleChart = InputTypedChart<IRBubbleChart>;

/** 气泡图 `bubbleChart` 工厂函数接受的完整配置选项 */
export type BubbleChartOptions = InputChartCommon<IRBubbleChart> &
  Pick<InputBubbleChart, 'encodings' | 'properties' | 'guides' | 'marks'>;
