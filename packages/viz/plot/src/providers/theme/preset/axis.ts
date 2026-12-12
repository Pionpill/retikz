import type { ThemeMode } from '@retikz/core';

import type { IRPlotAxisDefaults, IRPlotAxisRules } from '../../../schemas';

/** 返回指定主题模式下的中性坐标轴视觉默认配置 */
export const getNeutralAxisDefaults = (mode: ThemeMode): IRPlotAxisDefaults => {
  void mode;
  return {
    line: { stroke: 'currentColor', strokeWidth: 1, drawOpacity: 1 },
    ticks: {
      mark: {
        kind: 'line',
        length: 6,
        line: { stroke: 'currentColor' },
      },
    },
    tickLabels: {
      gap: 4,
      font: { size: 12 },
      textColor: 'currentColor',
    },
    title: {
      padding: 12,
      font: { size: 12, weight: 600 },
      textColor: 'currentColor',
    },
    grid: false,
  };
};

/** 返回中性默认基线的坐标轴维度规则列表 */
export const getNeutralAxisRules = (): IRPlotAxisRules => [
  {
    select: { dimension: ['x', 'y'] },
    axis: {
      grid: {
        stroke: 'currentColor',
        strokeWidth: 1,
        drawOpacity: 0.15,
        includeDomain: true,
      },
    },
  },
];
