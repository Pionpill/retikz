import type { ThemeMode } from '@retikz/core';

import type { IRPlotAreaDefaults } from '../../../schemas';

/** 返回指定主题模式下的中性绘图区视觉默认配置 */
export const getNeutralPlotAreaDefaults = (mode: ThemeMode): IRPlotAreaDefaults => {
  void mode;
  return { fill: 'none' };
};
