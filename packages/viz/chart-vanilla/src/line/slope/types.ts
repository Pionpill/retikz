import type { IRSlopeChart } from '@retikz/chart/line';

import type { InputTypedChart, InputChartCommon } from '../../_authoring';

/** 坡度图 `normalizeSlopeChart` 接受的无框架源组装输入类型 */
export type InputSlopeChart = InputTypedChart<IRSlopeChart>;

/** 坡度图 `slopeChart` 工厂函数接受的完整配置选项 */
export type SlopeChartOptions = InputChartCommon<IRSlopeChart> &
  Pick<InputSlopeChart, 'encodings' | 'properties' | 'guides' | 'marks'>;
