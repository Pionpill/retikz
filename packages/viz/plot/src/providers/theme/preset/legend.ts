import type { ThemeMode } from '@retikz/core';

import type { IRPlotDefaults } from '../../../schemas';
import { LegendSymbolFit } from '../../../schemas';

/** 返回指定主题模式下的中性图例视觉默认配置 */
export const getNeutralLegendDefaults = (mode: ThemeMode): NonNullable<IRPlotDefaults['legend']> => {
  void mode;
  return {
    title: {
      font: { size: 12, weight: 600 },
      textColor: 'currentColor',
    },
    label: {
      font: { size: 12 },
      textColor: 'currentColor',
    },
    swatchSize: 14,
    swatchGap: 6,
    entryGap: 6,
    titleGap: 6,
    rampLength: 100,
    rampThickness: 12,
    symbolSize: 14,
    symbolScale: 1,
    symbolFit: LegendSymbolFit.Fit,
  };
};
