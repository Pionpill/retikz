import type { ThemeMode } from '@retikz/core';

import type { IRPlotTypographyDefaults } from '../../../schemas';

/** 返回指定主题模式下的中性全局排版视觉默认配置 */
export const getNeutralTypographyDefaults = (mode: ThemeMode): IRPlotTypographyDefaults => {
  void mode;
  return {
    font: { family: 'sans-serif', size: 12 },
    textColor: 'currentColor',
  };
};
